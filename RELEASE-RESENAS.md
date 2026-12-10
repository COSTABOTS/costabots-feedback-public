# Publicación y vuelta atrás · Valoraciones de Wyndham

## Alcance

Solo el frontend de `COSTABOTS/costabots-feedback-public`. No editar la Edge Function
`public-api`, Supabase, el envío WhatsApp, las reservas, Manager, Assistant, Admin,
el widget, los dominios o DNS.

Los enlaces se muestran después de que la consulta existente confirme una reserva
y el nombre devuelto coincida con el local. No se usa la nota ni se exige rellenar
la encuesta. No se heredan enlaces de otro local.

| Restaurante | Google Maps | Tripadvisor |
| --- | --- | --- |
| Safari | Ficha verificada, Polar Sol | Ficha verificada, Wyndham, d8680692 |
| ZAC’S | Ficha verificada, Marina del Sol 290 | Ficha verificada, Ramada Wyndham, d26577295 |
| Grand Italia | Ficha verificada, San Diego Suites / Av. Sunset 2 | Oculto: ficha propia no confirmada |

Los botones abren la ficha de cada plataforma. No publican automáticamente.
No enlazar Grand Italia a la ficha del hotel, de Safari o de otro negocio.

## Antes de publicación (requiere autorización aparte)

1. Confirmar que el proyecto de hosting y el dominio activos corresponden solo a
   este formulario. Guardar identificador, URL y commit del despliegue actual.
2. Compilar la candidata y la versión de recuperación desde la misma revisión:
   `npm ci`, `npm run build -- --outDir dist-candidate` y
   `VITE_WYNDHAM_REVIEW_LINKS=off npm run build -- --outDir dist-rollback`.
3. Con las dependencias externas sustituidas por datos de prueba, verificar en
   móvil español/inglés los tres restaurantes con 1–5 estrellas, y al volver a
   abrir el formulario. Verificar los enlaces visibles también sin enviar una
   nota. Comprobar ausencia de destinos si falla la consulta, falta la reserva o
   el nombre no corresponde. Comprobar también que la versión de recuperación
   conserva envío privado y agradecimiento sin botones de reseña de Wyndham.
4. Si el hosting permite vista previa privada, preparar y verificar ambas sin
   mover el dominio público. No probar con reservas o contactos reales. En
   producción, hacer solo comprobaciones de lectura salvo autorización expresa.
5. Con el visto bueno, publicar únicamente la candidata de este frontend. Validar
   carga de la ruta de feedback y navegación de disponibilidad en Safari sin
   confirmar una reserva. No enviar WhatsApps ni publicar reseñas de prueba.

## Recuperación

- Si hay un enlace incorrecto o un problema en los botones, promover la versión
  de recuperación del mismo frontend. Apaga los botones de los tres locales y
  conserva la encuesta, sin reintroducir la selección de reseñas por nota.
- Si no carga el formulario o no permite enviar feedback, restaurar el despliegue
  anterior de ese mismo proyecto y verificar su ruta. La versión histórica
  puede volver a mostrar botones selectivos; retirar esa invitación antes de usarla
  comercialmente y priorizar la versión neutral. No revertir Supabase ni
  tocar el dominio de reservas o Manager.
- Verificar la recuperación en el mismo dominio del formulario y registrar la
  revisión activa. No se ha ejecutado un cambio de hosting ni una restauración real.

## Prueba aislada

Chromium a 375 px. Backend, comentarios y destinatarios de WhatsApp simulados,
sin datos reales ni llamadas a producción. La prueba no acredita entrega de
WhatsApp ni una reserva real: esas rutas no se modifican.
