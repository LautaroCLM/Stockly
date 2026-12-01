# 14 — Módulo Mercado Pago (fase 1: solo ver y confirmar cobros)

Estado: **plan, falta aprobar**.

## Alcance

Solo lectura: ver los pagos que entraron a la cuenta de Mercado Pago de la empresa y **confirmar que una venta fue cobrada**.
No genera QR ni links de cobro, no devuelve plata, no retira ni mueve dinero.

## Vinculación (decisión pendiente)

- **Opción recomendada: access token pegado por el administrador.** Se copia del panel de desarrolladores de Mercado Pago
  ("Tus integraciones" → Credenciales) y se pega en Stockly. Sirve para el uso real (dos empresas propias, app no pública) y no requiere
  registrar una aplicación con redirección.
- Opción alternativa: botón "Conectar con Mercado Pago" (OAuth). Pide registrar una aplicación y una URL de retorno; queda para después
  si Stockly se abre a más empresas.
- En ambos casos el token se guarda **cifrado en el servidor** (como el certificado de ARCA) y nunca llega al navegador.
  Cada empresa tiene su propia cuenta. Solo el Master Admin vincula o desvincula.

## Base de datos (migración, RLS y pgTAP)

1. `mp_connections`: una fila por empresa (id de la cuenta de Mercado Pago, token cifrado, estado, quién y cuándo vinculó). Sin lectura del token desde el cliente.
2. `sale_mp_confirmations`: `sale_id`, `mp_payment_id` (único: un pago no confirma dos ventas), monto, pagador, fecha, quién confirmó.
3. Permiso nuevo `mercadopago` (empleado: sin acceso por defecto; el admin siempre opera).

## Servidor (Edge Function `mercadopago`, TypeScript)

- Acciones: guardar/probar el token, desvincular, listar pagos recientes (consulta en vivo a la API de Mercado Pago, solo pagos aprobados),
  confirmar una venta con un pago.
- Al confirmar, el servidor vuelve a pedir ese pago a Mercado Pago y verifica que esté aprobado y que el monto coincida con lo cobrado en la venta
  (nunca se confía en lo que manda el navegador).

## Pantallas (src/features/mercadopago)

- **Vincular cuenta** (admin): pegar token, probar conexión, ver a qué cuenta quedó conectada, desvincular.
- **Pagos recibidos**: lista de hoy (con filtro Hoy/Ayer/fecha) con monto, pagador, hora y estado, y botón **Actualizar**.
- **Confirmar una venta**: de cada pago se elige la venta que corresponde entre las ventas pendientes de confirmar (cobradas por transferencia o tarjeta),
  con sugerencia automática por monto y hora cercana. La venta queda marcada "Pago confirmado en Mercado Pago".
- Estados de carga, vacío y error en todo; sin cuenta vinculada, una guía que explica cómo hacerlo.

## Fuera de la fase 1

Aviso automático cuando entra un pago (webhook), QR y links de cobro, devoluciones, conciliación del día completo, OAuth.

## Pruebas y riesgos

- Tests de la lógica de coincidencia (monto, hora, un pago una sola vez) y pgTAP de permisos y aislamiento entre empresas.
- Se prueba con tu cuenta de Mercado Pago. Para no depender de dinero real, primero con credenciales de prueba si Mercado Pago las ofrece para tu cuenta.
- Riesgo: la forma exacta de la respuesta de la API se confirma con tu cuenta antes de cerrar la fase.
