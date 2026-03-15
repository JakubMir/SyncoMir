FROM gradle:8.12-jdk21 AS build
WORKDIR /app

COPY build.gradle settings.gradle ./

COPY src ./src

RUN gradle clean bootJar -x test

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/build/libs/*.jar app.jar
EXPOSE 8090
ENTRYPOINT ["java", "-jar", "app.jar"]