package com.pose.backend.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.pose.backend.api.ApiRequestException;
import com.pose.backend.api.JsonInput;
import com.pose.backend.audit.FoundationAuditRepository;
import com.pose.backend.conversation.ConversationAccessScope;
import com.pose.backend.identity.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.*;

@Service
public class CustomerSignalService {
    public record Signal(UUID id,String signalType,String value,Double confidence,String evidenceText,String source,String status,UUID messageId,UUID invocationId,String modelVersion,UUID reviewedBy,java.time.Instant reviewedAt,java.time.Instant createdAt) {}
    public record Extraction(UUID messageId,UUID invocationId,String status,String errorCode,int created) {}
    public record ExtractionResponse(List<Extraction> results,long remaining) {}
    private final JdbcTemplate jdbc; private final AiContextBuilder contexts; private final SignalExtractionProcessor processor; private final ConversationAccessScope conversationScope;
    private final FoundationAuditRepository audit; private final Clock clock; private final int maxMessages; private final java.time.Duration requestBudget;
    public CustomerSignalService(JdbcTemplate jdbc,AiContextBuilder contexts,SignalExtractionProcessor processor,AiSettings settings,FoundationAuditRepository audit,Clock clock,ConversationAccessScope conversationScope) {
        this.conversationScope=conversationScope;this.jdbc=jdbc;this.contexts=contexts;this.processor=processor;this.audit=audit;this.clock=clock;this.maxMessages=settings.signalMaxMessages();this.requestBudget=java.time.Duration.ofSeconds(settings.signalRequestBudgetSeconds());
    }
    private void scope(ActorContext actor,String type,UUID id,PermissionCode permission) {
        if(actor.hasRole(RoleCode.DATA_STAFF)||!actor.hasPermission(permission)||!actor.hasPermission(PermissionCode.CONVERSATION_READ)
                || ("CUSTOMER".equals(type) && !actor.hasPermission(PermissionCode.AI_ASSIST_USE)))FoundationAccess.denyPermission();
        contexts.build(actor,type,id,AiUseCase.SIGNAL_EXTRACT);
    }
    private ConversationAccessScope.Scope readable(ActorContext actor) {
        return conversationScope.readable(actor,"c","ca").orElse(new ConversationAccessScope.Scope("1=0",List.of()));
    }
    private Object[] parameters(ConversationAccessScope.Scope scope,Object... values) {
        var result=new ArrayList<Object>(Arrays.asList(values)); result.addAll(scope.args()); return result.toArray();
    }
    private static final String CHANNEL_JOIN=" JOIN channel_accounts ca ON ca.organization_id=c.organization_id AND ca.id=c.channel_account_id ";
    @Transactional(readOnly=true)
    public List<Signal> list(ActorContext actor,String type,UUID id) {
        scope(actor,type,id,PermissionCode.CONVERSATION_READ);
        String column=subjectColumn(type);
        var access=readable(actor);
        return jdbc.query("SELECT s.* FROM customer_signals s JOIN conversation_messages m ON m.organization_id=s.organization_id AND m.id=s.message_id JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id "+CHANNEL_JOIN+" WHERE s.organization_id=? AND s."+column+"=? AND c."+column+"=s."+column+" AND "+access.where()+" ORDER BY s.created_at DESC,s.id",(rs,n)->map(rs),parameters(access,actor.organizationId(),id));
    }
    public record InboundMessage(UUID id,java.time.Instant occurredAt,String preview) {}
    @Transactional(readOnly=true)
    public List<InboundMessage> inboundMessages(ActorContext actor,String type,UUID id) {
        scope(actor,type,id,PermissionCode.AI_SIGNAL_REVIEW);
        String column=subjectColumn(type);
        var access=readable(actor);
        return jdbc.query("SELECT m.id,m.occurred_at,substring(m.content,1,160) AS preview FROM conversation_messages m JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id "+CHANNEL_JOIN+" WHERE c.organization_id=? AND c."+column+"=? AND m.direction='INBOUND' AND "+access.where()+" ORDER BY m.occurred_at DESC,m.id DESC LIMIT 100",(rs,n)->new InboundMessage(rs.getObject("id",UUID.class),rs.getTimestamp("occurred_at").toInstant(),rs.getString("preview")),parameters(access,actor.organizationId(),id));
    }
    @Transactional
    public Signal createHuman(ActorContext actor,JsonNode body) {
        JsonInput input=JsonInput.of(body,"subjectType","subjectId","messageId","signalType","value","evidenceText");
        String type=input.text("subjectType",20,true,false); UUID subject=input.uuid("subjectId");
        scope(actor,type,subject,PermissionCode.AI_SIGNAL_REVIEW);
        String column=subjectColumn(type); UUID message=input.uuid("messageId");
        String signalType=input.text("signalType",30,true,false),value=input.text("value",80,true,false);
        if(!Set.of("INTENT","SENTIMENT").contains(signalType))throw ApiRequestException.unprocessable("signalType","Loại tín hiệu không hợp lệ.");
        if(!SignalOutputFilter.valid(signalType,value))throw ApiRequestException.unprocessable("value","Giá trị tín hiệu không hợp lệ.");
        JsonNode evidenceNode=body.get("evidenceText"); String evidence=null;
        if(evidenceNode!=null && !evidenceNode.isNull()) {
            if(!evidenceNode.isTextual() || evidenceNode.asText().length()>500)throw ApiRequestException.unprocessable("evidenceText","Đoạn trích không hợp lệ hoặc dài quá 500 ký tự.");
            evidence=evidenceNode.asText(); if(evidence.isEmpty())evidence=null;
        }
        var access=readable(actor);
        var messages=jdbc.query("SELECT m.content FROM conversation_messages m JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id "+CHANNEL_JOIN+" WHERE c.organization_id=? AND c."+column+"=? AND m.id=? AND m.direction='INBOUND' AND "+access.where()+" FOR UPDATE",(rs,n)->rs.getString(1),parameters(access,actor.organizationId(),subject,message));
        if(messages.isEmpty())throw ApiRequestException.unprocessable("messageId","Tin nhắn không hợp lệ cho hồ sơ này.");
        if(evidence!=null && !messages.getFirst().contains(evidence))throw ApiRequestException.unprocessable("evidenceText","Đoạn trích phải có trong tin nhắn.");
        Integer duplicates=jdbc.queryForObject("SELECT count(*) FROM customer_signals WHERE organization_id=? AND message_id=? AND signal_type=? AND source='HUMAN'",Integer.class,actor.organizationId(),message,signalType);
        if(duplicates!=null && duplicates>0)throw ApiRequestException.conflict("AI_SIGNAL_DUPLICATE");
        UUID id=UUID.randomUUID(); var now=clock.instant();
        try {jdbc.update("INSERT INTO customer_signals(id,organization_id,lead_id,customer_id,message_id,signal_type,\"value\",confidence,evidence_text,source,ai_message_id,human_message_id,invocation_id,status,model_version,reviewed_by_user_id,reviewed_at,created_at) VALUES (?,?,?,?,?,?,?,NULL,?,'HUMAN',NULL,?,NULL,'ACCEPTED',NULL,?,?,?)",id,actor.organizationId(),"LEAD".equals(type)?subject:null,"CUSTOMER".equals(type)?subject:null,message,signalType,value,evidence,message,actor.userId(),Timestamp.from(now),Timestamp.from(now));}
        catch(org.springframework.dao.DuplicateKeyException ex){throw ApiRequestException.conflict("AI_SIGNAL_DUPLICATE");}
        audit.record(actor,"AI_SIGNAL_CREATED","CUSTOMER_SIGNAL",id,null,Map.of("id",id,"signalType",signalType,"value",value,"createdBy",actor.userId()),now);
        return jdbc.queryForObject("SELECT * FROM customer_signals WHERE organization_id=? AND id=?",(rs,n)->map(rs),actor.organizationId(),id);
    }
    public ExtractionResponse extract(ActorContext actor,String type,UUID id) {
        var requestStarted=clock.instant();
        scope(actor,type,id,PermissionCode.AI_ASSIST_USE);
        String column=subjectColumn(type);
        var access=readable(actor);
        String pending=" FROM conversation_messages m JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id "+CHANNEL_JOIN+" WHERE c.organization_id=? AND c."+column+"=? AND "+access.where()+" AND m.direction='INBOUND' AND NOT EXISTS (SELECT 1 FROM customer_signal_extractions e WHERE e.organization_id=m.organization_id AND e.message_id=m.id AND e.status='SUCCEEDED') AND (SELECT count(*) FROM customer_signal_extractions e WHERE e.organization_id=m.organization_id AND e.message_id=m.id AND e.status='FAILED' AND e.error_code='INVALID_OUTPUT') < 2";
        var queryArgs=new ArrayList<Object>(Arrays.asList(parameters(access,actor.organizationId(),id))); queryArgs.add(maxMessages);
        var messages=jdbc.query("SELECT m.id,m.content"+pending+" ORDER BY m.occurred_at DESC,m.id DESC LIMIT ?",(rs,n)->Map.entry(rs.getObject("id",UUID.class),rs.getString("content")),queryArgs.toArray());
        List<Extraction> results=new ArrayList<>();
        for(var message:messages) {
            if(!results.isEmpty() && java.time.Duration.between(requestStarted,clock.instant()).compareTo(requestBudget)>0)break;
            var result=processor.process(actor.organizationId(),actor,type,id,message.getKey(),message.getValue());
            results.add(result);
            if("DISABLED".equals(result.status())||"BLOCKED_BUDGET".equals(result.status())) break;
        }
        Long remaining=jdbc.queryForObject("SELECT count(*)"+pending,Long.class,parameters(access,actor.organizationId(),id));
        return new ExtractionResponse(List.copyOf(results),remaining==null?0:remaining);
    }
    @Transactional
    public Signal review(ActorContext actor,UUID id,String action,JsonNode body) {
        if(actor.hasRole(RoleCode.DATA_STAFF)||!actor.hasPermission(PermissionCode.AI_SIGNAL_REVIEW)||!actor.hasPermission(PermissionCode.CONVERSATION_READ))FoundationAccess.denyPermission();
        var access=readable(actor);
        var rows=jdbc.query("SELECT s.* FROM customer_signals s JOIN conversation_messages m ON m.organization_id=s.organization_id AND m.id=s.message_id JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id "+CHANNEL_JOIN+" WHERE s.organization_id=? AND s.id=? AND ((s.lead_id IS NOT NULL AND s.lead_id=c.lead_id) OR (s.customer_id IS NOT NULL AND s.customer_id=c.customer_id)) AND "+access.where()+" FOR UPDATE",(rs,n)->map(rs),parameters(access,actor.organizationId(),id));
        if(rows.isEmpty()) throw ApiRequestException.notFound();
        Signal before=rows.getFirst();
        var subjects=jdbc.queryForMap("SELECT lead_id,customer_id FROM customer_signals WHERE organization_id=? AND id=?",actor.organizationId(),id);
        UUID lead=(UUID)subjects.get("lead_id"), customer=(UUID)subjects.get("customer_id");
        if(customer!=null && !actor.hasPermission(PermissionCode.AI_ASSIST_USE))FoundationAccess.denyPermission();
        contexts.build(actor,lead!=null?"LEAD":"CUSTOMER",lead!=null?lead:customer,AiUseCase.SIGNAL_EXTRACT);
        String column=lead!=null?"lead_id":"customer_id";
        Integer linked=jdbc.queryForObject("SELECT count(*) FROM customer_signals s JOIN conversation_messages m ON m.organization_id=s.organization_id AND m.id=s.message_id JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id WHERE s.organization_id=? AND s.id=? AND c."+column+"=s."+column,Integer.class,actor.organizationId(),id);
        if(linked==null||linked==0)FoundationAccess.denyScope();
        if(!"PROPOSED".equals(before.status()))throw ApiRequestException.conflict("AI_SIGNAL_REVIEWED");
        String value=before.value(); String status;
        if("edit".equals(action)) {
            JsonInput.of(body,"value"); JsonNode field=body==null?null:body.get("value");
            if(field==null||!field.isTextual()||!SignalOutputFilter.valid(before.signalType(),field.asText()))throw ApiRequestException.unprocessable("value","Giá trị tín hiệu không hợp lệ.");
            value=field.asText();status="EDITED";
        } else status="accept".equals(action)?"ACCEPTED":"REJECTED";
        var now=clock.instant();jdbc.update("UPDATE customer_signals SET \"value\"=?,status=?,reviewed_by_user_id=?,reviewed_at=? WHERE organization_id=? AND id=?",value,status,actor.userId(),Timestamp.from(now),actor.organizationId(),id);
        audit.record(actor,"AI_SIGNAL_"+status,"CUSTOMER_SIGNAL",id,null,Map.of("id",id),now);
        return jdbc.queryForObject("SELECT * FROM customer_signals WHERE organization_id=? AND id=?",(rs,n)->map(rs),actor.organizationId(),id);
    }
    private static String subjectColumn(String type) {if("CUSTOMER".equals(type))return "customer_id";if("LEAD".equals(type))return "lead_id";throw JsonInput.invalid("subjectType","Loại hồ sơ không hợp lệ.");}
    private static Signal map(java.sql.ResultSet r) throws java.sql.SQLException {
        Timestamp reviewed=r.getTimestamp("reviewed_at"); Object confidence=r.getObject("confidence");
        return new Signal(r.getObject("id",UUID.class),r.getString("signal_type"),r.getString("value"),confidence==null?null:((Number)confidence).doubleValue(),r.getString("evidence_text"),r.getString("source"),r.getString("status"),r.getObject("message_id",UUID.class),r.getObject("invocation_id",UUID.class),r.getString("model_version"),r.getObject("reviewed_by_user_id",UUID.class),reviewed==null?null:reviewed.toInstant(),r.getTimestamp("created_at").toInstant());
    }
}
