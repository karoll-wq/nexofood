# NexoFood

Aplicación web de menú digital para restaurantes desarrollada como proyecto formativo ADSO (SENA Regional Huila · CIES) y desplegada en contenedores con Docker Compose.

La arquitectura está compuesta por tres servicios:
- **frontend**: interfaz web en React + Vite compilada en construcción multi-etapa y servida con Nginx (
ginx:1.27-alpine).
- **backend**: API REST en Node.js + Express (
ode:20-alpine) que gestiona el catálogo de platos y se conecta a MySQL usando variables de entorno.
- **db**: base de datos relacional mysql:8.4 con volumen persistente (datos), verificación de salud (healthcheck) y sin puerto expuesto al exterior.

## Requisitos
- Docker y Docker Compose (v2 o superior)

## Cómo desplegar
1. Clonar el repositorio:
   ```bash
   git clone https://github.com/karoll-wq/nexofood.git
   cd nexofood
   ```
2. Copiar .env.example a .env y completar los valores deseados:
   ```bash
   cp .env.example .env
   ```
3. Construir y levantar todos los servicios:
   ```bash
   docker compose up -d --build
   ```
4. Verificar que todos los servicios estén activos (db en estado healthy):
   ```bash
   docker compose ps
   ```
5. Abrir en el navegador: http://localhost:8080

## Servicios y puertos
| Servicio | Imagen | Puerto | Descripción |
| --- | --- | --- | --- |
| rontend | karoll18/nexofood-web:2.0 (Nginx 1.27 Alpine) | 8080:80 | Interfaz web de NexoFood |
| ackend | karoll18/nexofood-api:2.0 (Node 20 Alpine) | 3000:3000 | API REST /api/health y /api/platos |
| db | mysql:8.4 | Interno 3306 (no publicado) | Base de datos relacional con volumen datos |

## Imágenes en Docker Hub
- https://hub.docker.com/r/karoll18/nexofood-api
- https://hub.docker.com/r/karoll18/nexofood-web

## Autor
Karoll Nikol Coronado Bermeo · Ficha 3407799 (Curso Docker · Ficha 3663942)