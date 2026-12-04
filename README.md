# LogiTrans Express - Frontend

Interfaz web para la gestión operativa de transporte y logística (conductores, vehículos, rutas, programación y seguimiento de viajes).

## Tecnologías
- HTML5 (`index.html`, `dashboard.html`)
- CSS3 puro (`css/styles.css`, sin frameworks)
- JavaScript Vanilla (`js/config.js`, `js/api.js`, `js/auth.js`, `js/dashboard.js`, `js/conductores.js`, `js/vehiculos.js`, `js/rutas.js`, `js/viajes.js`)

## Cómo ejecutarlo
1. Asegúrate de tener activos los 5 microservicios del backend (puertos `8001` a `8005`).
2. En la carpeta `frontend-logistica`, ejecuta:
   `php -S 127.0.0.1:8080`
3. Abre en el navegador: `http://127.0.0.1:8080/index.html`

## Usuarios de prueba
- **Administrador:** `admin` / `admin123`
- **Logística:** `logistica` / `logistica123`