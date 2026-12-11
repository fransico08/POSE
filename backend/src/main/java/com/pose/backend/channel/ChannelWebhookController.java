package com.pose.backend.channel;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pose.backend.api.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;

@RestController
@Profile("!telegram-smoke")
@RequestMapping("/api/v1/channels")
public class ChannelWebhookController {
    private static final int MAX_BODY_BYTES = 64 * 1024;
    private static final Logger log = LoggerFactory.getLogger(ChannelWebhookController.class);
    private final ChannelWebhookService service;
    private final ObjectMapper mapper;

    public ChannelWebhookController(ChannelWebhookService service, ObjectMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping(path = "/messenger/webhook")
    public ResponseEntity<?> verifyMessenger(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.verify_token", required = false) String verifyToken,
            @RequestParam(name = "hub.challenge", required = false) String challenge,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(service.verifyMessengerChallenge(mode, verifyToken, challenge));
        } catch (ChannelWebhookException exception) {
            return error(request, exception.status(), exception.code(), exception.getMessage());
        }
    }

    @PostMapping(path = "/{type}/webhook", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> receive(
            @PathVariable String type,
            @RequestHeader(value = "X-Telegram-Bot-Api-Secret-Token", required = false) String telegramSecret,
            @RequestHeader(value = "X-POSE-Webhook-Secret", required = false) String zaloSecret,
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String messengerSignature,
            HttpServletRequest request) {
        String normalized = type.replace('-', '_');
        boolean messenger = "messenger".equalsIgnoreCase(normalized);
        if (messenger) {
            log.info("Messenger webhook POST received contentTypeJson={} contentLength={} signaturePresent={}",
                    isJson(request.getContentType()), request.getContentLengthLong(),
                    messengerSignature != null && !messengerSignature.isBlank());
        }
        if (!isJson(request.getContentType())) {
            logRejection(messenger, 415, "UNSUPPORTED_MEDIA_TYPE");
            return error(request, 415, "UNSUPPORTED_MEDIA_TYPE", "Webhook chỉ nhận nội dung JSON.");
        }
        if (request.getContentLengthLong() > MAX_BODY_BYTES) {
            logRejection(messenger, 413, "REQUEST_TOO_LARGE");
            return error(request, 413, "REQUEST_TOO_LARGE", "Payload webhook vượt quá giới hạn cho phép.");
        }

        final byte[] body;
        try (InputStream input = request.getInputStream()) {
            body = input.readNBytes(MAX_BODY_BYTES + 1);
        } catch (IOException exception) {
            logRejection(messenger, 400, "VALIDATION_ERROR");
            return error(request, 400, "VALIDATION_ERROR", "Payload webhook không hợp lệ.");
        }
        if (body.length > MAX_BODY_BYTES) {
            logRejection(messenger, 413, "REQUEST_TOO_LARGE");
            return error(request, 413, "REQUEST_TOO_LARGE", "Payload webhook vượt quá giới hạn cho phép.");
        }

        final JsonNode payload;
        try {
            payload = mapper.readTree(body);
        } catch (IOException exception) {
            logRejection(messenger, 400, "VALIDATION_ERROR");
            return error(request, 400, "VALIDATION_ERROR", "Payload webhook không hợp lệ.");
        }
        if (messenger) {
            log.info("Messenger webhook payload shape entries={} events={} textMessages={}",
                    countMessengerEntries(payload), countMessengerEvents(payload), countMessengerTextMessages(payload));
        }
        String secret = "zalo_sim".equalsIgnoreCase(normalized) ? zaloSecret : telegramSecret;
        try {
            if (messenger) {
                MessengerWebhookAck ack = service.receiveMessenger(body, messengerSignature, payload);
                log.info("Messenger webhook processed accepted={} duplicates={}", ack.accepted(), ack.duplicates());
                return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                        .body(ack);
            }
            return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .body(service.receive(type, secret, payload));
        } catch (ChannelWebhookException exception) {
            logRejection(messenger, exception.status(), exception.code());
            return error(request, exception.status(), exception.code(), exception.getMessage());
        } catch (RuntimeException exception) {
            if (messenger) {
                log.error("Messenger webhook failed status=500 exception={}", exception.getClass().getSimpleName());
            }
            throw exception;
        }
    }

    private static void logRejection(boolean messenger, int status, String code) {
        if (messenger) log.warn("Messenger webhook rejected status={} code={}", status, code);
    }

    private static int countMessengerEntries(JsonNode payload) {
        JsonNode entries = payload == null ? null : payload.get("entry");
        return entries != null && entries.isArray() ? entries.size() : 0;
    }

    private static int countMessengerEvents(JsonNode payload) {
        JsonNode entries = payload == null ? null : payload.get("entry");
        if (entries == null || !entries.isArray()) return 0;
        int count = 0;
        for (JsonNode entry : entries) {
            JsonNode events = entry.path("messaging");
            if (events.isArray()) count += events.size();
        }
        return count;
    }

    private static int countMessengerTextMessages(JsonNode payload) {
        JsonNode entries = payload == null ? null : payload.get("entry");
        if (entries == null || !entries.isArray()) return 0;
        int count = 0;
        for (JsonNode entry : entries) {
            JsonNode events = entry.path("messaging");
            if (!events.isArray()) continue;
            for (JsonNode event : events) {
                JsonNode message = event.path("message");
                JsonNode text = message.get("text");
                if (message.isObject() && !message.path("is_echo").asBoolean(false)
                        && text != null && text.isTextual() && !text.asText().isBlank()) {
                    count++;
                }
            }
        }
        return count;
    }

    private static boolean isJson(String contentType) {
        if (contentType == null) return false;
        try {
            return MediaType.parseMediaType(contentType).isCompatibleWith(MediaType.APPLICATION_JSON);
        } catch (org.springframework.http.InvalidMediaTypeException exception) {
            return false;
        }
    }

    private static ResponseEntity<ApiError> error(HttpServletRequest request, int status, String code, String message) {
        ApiError body = ApiError.of(request, code, message, List.of());
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON)
                .cacheControl(CacheControl.noStore()).header("X-Trace-Id", body.traceId()).body(body);
    }
}
