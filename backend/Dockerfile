FROM maven:3.9.9-eclipse-temurin-21 AS builder
WORKDIR /workspace

COPY pom.xml ./
COPY automation/workflow-core/pom.xml automation/workflow-core/pom.xml
COPY backend/pom.xml backend/pom.xml
RUN mvn -B -pl backend -am dependency:go-offline

COPY automation/workflow-core/src automation/workflow-core/src
COPY backend/src backend/src
RUN mvn -B -pl backend -am package -DskipTests

FROM eclipse-temurin:21-jre-noble AS runtime
WORKDIR /app

RUN groupadd --system --gid 10001 pose \
    && useradd --system --uid 10001 --gid pose --home-dir /app --shell /usr/sbin/nologin pose

COPY --from=builder --chown=pose:pose /workspace/backend/target/pose-backend-0.1.0-SNAPSHOT.jar /app/app.jar

USER pose
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
