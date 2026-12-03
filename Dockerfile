# 1) Frontend: react-scripts 3 necesita Node <= 16 (webpack 4).
FROM node:16-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2) Backend: binario estático usando las dependencias de vendor/.
FROM golang:1.22-alpine AS backend
WORKDIR /app
COPY go.mod go.sum ./
COPY vendor/ vendor/
COPY *.go ./
RUN CGO_ENABLED=0 go build -mod=vendor -trimpath -ldflags="-s -w" -o /app/server .

# 3) Imagen final: binario + build del frontend.
FROM alpine:3.20
RUN adduser -D app
WORKDIR /app
COPY --from=backend /app/server ./server
COPY --from=frontend /app/frontend/build ./frontend/build
USER app
# El hosting define $PORT; 8080 es el valor por defecto si no lo hace.
ENV PORT=8080 GIN_MODE=release
EXPOSE 8080
CMD ["./server"]
