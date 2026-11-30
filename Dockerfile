FROM eclipse-temurin:21-jdk-noble AS build
WORKDIR /build

COPY backend/mvnw backend/pom.xml ./
COPY backend/.mvn/ .mvn/
COPY backend/src/main/ src/main/
RUN sh ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre-noble
WORKDIR /app
COPY --from=build /build/target/*.jar app.jar

USER 10001:10001
EXPOSE 10000
CMD ["sh", "-c", "exec java -jar /app/app.jar --server.address=0.0.0.0 --server.port=${PORT:-10000}"]