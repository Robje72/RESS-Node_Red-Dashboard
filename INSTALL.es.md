# Instalar y actualizar el panel RESS

[English](INSTALL.md) · [Nederlands](INSTALL.nl.md) · [Deutsch](INSTALL.de.md) · [Français](INSTALL.fr.md) · **Español**

Válido para <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Qué hace cada pantalla y cada campo está en el [README](README.es.md).

| Tu situación | Empieza por |
| --- | --- |
| Todavía no tienes panel RESS | [1. Preparación](#1-preparación), después [2](#2-primera-instalación) y [3](#3-primeros-ajustes) |
| Ya tienes un panel RESS y quieres la última build | [4. Actualizar un panel RESS existente](#4-actualizar-un-panel-ress-existente) |
| Ya tienes flows propios o un panel propio en Node-RED | lee primero [5. Junto a flows propios o un panel propio](#5-junto-a-flows-propios-o-un-panel-propio) |
| Quieres iniciar sesión con cuentas y un PIN | [6. Módulo de acceso](#6-módulo-de-acceso-inicio-de-sesión-opcional) |
| También quieres usar el panel o la app fuera de casa | [9. Fuera de casa con una VPN](#9-fuera-de-casa-con-una-vpn-opcional) |

> **Atención: RESS controla tus inversores.** Después del primer deploy la batería está en espera (−50 W, sin carga ni descarga por parte de RESS). RESS solo sigue la planificación
> cuando la primera instalación en el panel está terminada. Haz los capítulos 2 y 3 seguidos, con una hora aproximadamente.

## 1. Preparación

**Qué necesitas**

- Un sistema Victron ESS que funcione: Multi(Plus) o Quattro con el asistente ESS, una batería con medición de SoC y un GX compatible con **Venus OS Large**
  (Cerbo GX, Cerbo-S GX, Ekrano GX, Venus GX, Octo GX, MultiPlus-II GX o EasySolar-II GX). El Color Control GX no lo es.
- Internet en el GX y un ordenador en la misma red. Un teléfono es poco práctico para Node-RED.
- Un contrato con precios por cuarto de hora o por hora. Por defecto RESS obtiene los precios neerlandeses de EnergyZero (sin cuenta). Si vives en otro lugar,
  configura otra fuente de precios, ver [6.5 APIs](README.es.md#65-apis).

**En el GX** (los nombres de los menús pueden variar un poco según la versión de Venus OS)

1. *Settings > General > Firmware > Online updates*: pon *Image type* en **Large** e instala la actualización. El GX se reinicia.
2. *Settings > Integrations*, apartado *Venus OS Large*: activa **Node-RED**. Si no lo ves, pon *Access level* en *User & Installer*.
3. *Settings > System setup > ESS*: elige **Optimized without BatteryLife**. Con *Keep batteries charged* RESS no puede controlar bien.
4. *Settings > Integrations > MQTT Access* (versiones antiguas: *Services > MQTT*): **actívalo**. RESS reconoce con ello tus inversores, y lo necesitas para un cargador VE, un JK-BMS y la app.
5. Comprueba que la zona horaria del GX es correcta.

**El paquete de Node-RED**

1. Abre `https://<dirección IP del GX>:1881`. Acepta el aviso del certificado. Usuario `admin`, con la contraseña del GX.
2. Menú ☰ > *Manage palette* > *Install*: busca **`@flowfuse/node-red-dashboard`** e instálalo (1.39.0 o más reciente). En un GX puede tardar unos minutos.
   El antiguo `node-red-dashboard` es otra cosa. Los nodos de Victron ya vienen con Venus OS Large.

## 2. Primera instalación

1. Descarga el archivo más reciente `RESS-Node_Red-Dashboard_…_buildN_….json` de la carpeta [`flows/`](flows/). No cambies nada en el archivo.
2. Si ya tienes flows, haz primero una copia de seguridad: menú ☰ > *Export* > *all flows* > *Download*. Lee también el [capítulo 5](#5-junto-a-flows-propios-o-un-panel-propio).
3. Menú ☰ > *Import* > *select a file to import*, elige el archivo y haz clic en **Import**. Obtienes diez pestañas, de *0. Toegang* a *9.0 Accugezondheid* (los nombres están en neerlandés).
4. Si aparece la pregunta *Some of the nodes you are importing already exist*, elige **View nodes…** y después **Import selected**, sin cambiar ninguna
   casilla. No elijas nunca *Import copy*: entonces todo recibe otro identificador y dejan de funcionar, entre otras cosas, el manual y los permisos de los invitados.
5. Haz clic en **Deploy**. La batería queda en espera hasta que hayas terminado el paso 9.
6. Abre el panel: `https://<dirección IP del GX>:1881/dashboard`. Elige tu idioma abajo en el menú lateral.
7. El panel abre la ventana **Primera instalación**. Paso 1, *Módulo de acceso*: haz clic en **Instalar desde el panel** y después apaga y vuelve a encender Node-RED una vez en el GX. La ventana continúa sola.
   Si no funciona, haz clic en *Hacerlo uno mismo por SSH* y sigue los pasos de la pantalla.
8. Paso 2, *Administrador*: escribe un nombre y elige tú mismo un PIN de 4 a 8 cifras. No hay PIN predeterminado. A partir de ahora inicias sesión con él.
   Si tienes una copia de seguridad de otro Cerbo, haz clic en *Importar una copia de seguridad* en cualquiera de las tres pantallas: así se rellena todo de una vez. Si ya la eliges en el paso 1, RESS la abre en cuanto funciona el módulo.
   Escribe el PIN con el que se creó la copia, mira las diferencias y haz clic en *Continuar*.
   Si RESS encuentra por sí mismo copias en el Cerbo, una tarjeta SD o una memoria USB, pregunta si quieres restaurar una. Tras iniciar sesión también pregunta si puede recuperar tu historial de la tarjeta SD. Si no quieres, haz clic en *No, configurar de nuevo*.
9. Paso 3, *Inversores y conexión*: RESS busca tus inversores. Comprueba el tipo, rellena los fusibles y la batería, mira la propuesta y haz clic en **Guardar y empezar**. Se abren las demás páginas.

¿Los nodos de Victron muestran *no config*? Arrastra un nodo de Victron de la paleta a una pestaña, bórralo de nuevo y haz clic en *Deploy*.

## 3. Primeros ajustes

Ve a **Ajustes**. Cada columna tiene su propio botón *Guardar*. Haz clic en el título de una parte para abrirla. El límite de conexión, las potencias y la capacidad de la batería ya los ha rellenado la primera instalación; si más tarde cambias algo en tus inversores, haz clic en **Ajuste rápido** en la columna 1. Repasa esto:

| Columna | Qué rellenas | Por defecto |
| --- | --- | --- |
| 1. Potencia Inversor y SoC | **Límite de conexión entrada**: la potencia de tu conexión a red. 3 × 25 A son unos 17 kW, 1 × 35 A unos 8 kW | 13,75 kW |
| 1. Potencia Inversor y SoC | **Carga y descarga, día y noche**: no más de lo que aguantan tus inversores y tu batería. La descarga se introduce como número negativo | día 13500 W, noche 6000 W |
| 1. Potencia Inversor y SoC | **SoC mínimo de descarga**: hasta aquí se vende la batería | 35% |
| 2. Márgenes de Ciclo y Fórmulas | **Impuesto eléctrico, IVA, recargos**: de tu propio contrato. Después de *Guardar* recibes un aviso con fórmulas propuestas; escríbelas en los campos de fórmula y guarda otra vez. Los valores predeterminados son para 2027: impuesto eléctrico 0,1065 € por kWh con IVA incluido y sin devolución del impuesto ni del IVA por lo que inyectas. | Países Bajos, 2027, recargo 0,02 € |
| 2. Márgenes de Ciclo y Fórmulas | **Fórmulas a partir de una fecha** (se puede hacer más tarde): si sabes que tus tarifas van a cambiar, introduce por adelantado la fecha y las nuevas fórmulas | vacío |
| 2. Márgenes de Ciclo y Fórmulas | **Bono solar máximo al año** (puede esperar): hasta cuántos kWh vertidos al año paga tu comercializadora el bono solar | vacío, sin máximo |
| 3. Ubicación y VRM | **Dirección** > *Buscar ubicación GPS*, para las horas de sol | Groninga (NL) |
| 3. Ubicación y VRM | **ID de sitio y token VRM** (puede ser más tarde): para las estadísticas y el programa de venta en VRM. El número está en la dirección de tu instalación en VRM; el token se crea en VRM en *Preferences > Integrations > Access tokens* | vacío |
| 4. Batería y Seguridad | **Capacidad batería** (al menos 1 kWh) y **SoC máximo al cargar** | 32 kWh, 100% |
| 4. Batería y seguridad | **Carga completa semanal** (se puede hacer más tarde): activada, con un día preferido, si tu batería tiene que llenarse del todo con regularidad para equilibrar las celdas | desactivado |
| 4. Batería y seguridad | **Seguir cargando coche tras 100%** (se puede hacer más tarde): cuánto tiempo puede seguir cargando el coche tras el 100 % para equilibrar sus celdas | 60 minutos |
| 6. API | **Previsión solar** (puede ser más tarde): clave gratuita de [meteoserver.nl](https://meteoserver.nl) (para los Países Bajos), tus paneles por orientación y *Obtener previsión solar* activado | desactivado |
| 9. Dispositivos externos | Nada, es opcional. Si tienes una bomba de calor, ventilación o sensor que informa por MQTT, o un dongle OBD2 en el coche, lo vinculas aquí, consulta [6.8 Dispositivos externos](README.es.md#68-dispositivos-externos) | vacío |

En *Gestión de energía*, desactiva **Bono Solar** si tu contrato no tiene bono solar. Deja **Dynamic ESS** desactivado si debe controlar RESS.

**¿Listo? Comprueba esto:**

1. La columna 4, parte *Límites GX*, muestra *OK: Optimized sin BatteryLife* en *Modo ESS en el GX*.
2. *Gestión de energía* muestra tu propio SoC, la potencia de red y los inversores.
3. *RESS* muestra los precios de hoy y una planificación.
4. No hay notificaciones rojas. *Programa de venta no enviado a VRM* es normal mientras el ID de sitio y el token estén vacíos.
5. Menos de un minuto después de la primera instalación, RESS sigue la planificación. En el primer bloque de carga y de descarga, comprueba que la potencia coincide con lo que has introducido.

El panel ya funciona. Las páginas de aparatos que no tienes (cargador VE, JK-BMS) quedan vacías. Siempre puedes pararlo todo: Node-RED, pestaña *0. Toegang*,
**RESS UIT** (apagado). Victron controla entonces la batería por sí mismo.

**Cargador VE, JK-BMS y app**

- **Cargador VE** (Victron EV Charging Station) y **JK-BMS** (por bus CAN o dbus-serialbattery) aparecen solos cuando están conectados al GX y MQTT está activado.
  El temporizador de carga está en la pestaña *7.0*; ya no hace falta un flow aparte.
- **App**: basta con MQTT activado en el GX; la pestaña *6.0* se encarga del resto.

## 4. Actualizar un panel RESS existente

**Esto se conserva**, porque está en archivos en el GX y no en los flows: todos los ajustes, el token VRM y las claves, las cuentas y los PIN, las estadísticas,
las mediciones de Salud de la batería y el estado de *RESS AAN/UIT* (encendido/apagado). No tienes que rellenar nada de nuevo.

Elige un momento sin bloque de carga o descarga y sin sesión de aprendizaje. Hasta que haces clic en *Deploy*, la build antigua sigue funcionando.

1. Lee en el README, en [Últimos cambios](README.es.md#últimos-cambios), qué hay de nuevo desde tu build. Tu número de build está abajo en el menú lateral.
2. Haz una copia de seguridad: menú ☰ > *Export* > *all flows* > *Download*.
3. Borra las pestañas antiguas de RESS: haz clic en la pestaña *0. Toegang*, mantén Mayús, haz clic en *9.0 Accugezondheid* y pulsa Supr. Deja tus propias pestañas.
4. Borra los nodos de configuración antiguos: menú ☰ > *Configuration nodes*, haz clic en uno, pulsa Ctrl+A (Mac: Cmd+A) y después Supr.
   **Si tienes flows propios, no hagas esto**, sino sigue el [capítulo 5](#5-junto-a-flows-propios-o-un-panel-propio).
5. Importa el archivo nuevo: menú ☰ > *Import* > *select a file to import* > **Import**. Si aparece la pregunta *already exist*, haz clic en *Cancel* y repite los pasos 3 y 4.
   Con *Import copy* todas las pestañas quedan duplicadas y dos RESS controlan a la vez.
6. Haz clic en **Deploy**.
7. Actualiza el panel en cada navegador abierto (Ctrl+F5) y comprueba el nuevo número de build abajo en el menú lateral. Repasa después las cinco comprobaciones del capítulo 3.

| Vienes de | Ten en cuenta |
| --- | --- |
| build 80 | Tus ajustes se mantienen y el módulo de acceso sigue siendo 1.5.1. Campo nuevo: **Cambiar la hora de inicio desde** (*Ajustes* > 2). Queda solo en 0,02 €; no tienes que rellenar nada. La planificación calcula con la potencia de carga alcanzada en cuanto se hayan medido al menos 3 cuartos de hora de carga en los últimos 7 días |
| build 79 | Tus ajustes se mantienen, no tienes que rellenar nada y el módulo de acceso sigue siendo 1.5.1. Si la batería está cargando o descargando según la planificación en ese momento, espera a que termine el bloque. Debajo de la barra de la página *RESS* está ahora el botón **Secuencia**. La comparación empieza con el primer cuarto de hora completo tras actualizar; de antes solo ves la medición |
| build 78 | **Puedes saltarte la build 79**: importa directamente esta build |
| build 78 | Tus ajustes se mantienen y no tienes que rellenar nada. Si la batería está cargando según la planificación en ese momento, espera a que termine el bloque. Hay un nuevo módulo de acceso, 1.5.1, solo para el nombre nuevo de las copias: en la ventana *Nuevo módulo de acceso* haz clic en **Instalar desde el panel** y después apaga y vuelve a encender Node-RED una vez en el GX. También puedes elegir *Más tarde*. Las copias con el nombre antiguo siguen en la lista y siguen sirviendo |
| build 77 | **Puedes saltarte la build 78**: importa directamente esta build |
| build 77 | Tus ajustes se mantienen. Hay un nuevo módulo de acceso, 1.5.1. El panel abre solo *Ajustes* con la ventana *Nuevo módulo de acceso*: haz clic en **Instalar desde el panel** y después apaga y vuelve a encender Node-RED una vez en el GX. También puedes elegir *Más tarde*: entonces solo faltan el nivel de batería del coche y las nuevas reglas de conservación de la tarjeta SD |
| build 77 | *Ajustes* tiene otro aspecto: cada parte se abre con un clic en su título. *Límites GX* y *Modo ESS en el GX* están ahora en la columna 4. *Revisar hasta* se llama *Conservar en el Cerbo*, y la conservación del registro se llama *Conservar en la tarjeta SD* y vale ahora para todo lo que hay en la tarjeta |
| build 77 | Si recibes un bono solar hasta un máximo al año, introdúcelo en *Ajustes* > 2 > *Bono solar máximo al año*. Comprueba también si tus fórmulas de venta para 2027 aún contienen IVA o impuesto eléctrico; RESS no cambia tus fórmulas por sí mismo |
| build 76 | Comprueba primero en *Ajustes* > 4 que **Capacidad batería** esté indicada (al menos 1 kWh). Si es 0, RESS no hace planificación y la batería queda en espera hasta que indiques el tamaño de tu batería; recibes un aviso. Tres campos de la columna 2 han desaparecido porque ya no hacían nada. No hay nada más que hacer: tus ajustes se mantienen. Sí hay un módulo de acceso nuevo, consulta la línea de arriba |
| build 75 | Hay un módulo de acceso nuevo, 1.5.1, para *¿Has olvidado tu PIN?*. El panel abre por sí solo *Ajustes* con la ventana *Nuevo módulo de acceso*: haz clic en **Instalar desde el panel** y después apaga y enciende Node-RED una vez en el GX. Todos vuelven a iniciar sesión; RESS pide entonces una fecha de nacimiento y una pregunta de seguridad. También puedes elegir *Más tarde*. Con el módulo antiguo todo sigue funcionando como antes. La carga inteligente carga ahora sin interrupción, a 6 A en los cuartos de hora más caros, y el cargador vuelve a *Apagado* después de cargar. Tus ajustes se conservan |
| build 74 | Tus ajustes se mantienen. Son nuevos *Seguir cargando desde SoC* (100 %), *Seguir cargando coche tras 100%* (60 minutos) y dos interruptores de ajuste automático (activados). El módulo de acceso pasa a 1.5.1, ver la línea de abajo |
| build 73 | **Puedes saltarte la build 74.** Al importar y tras un reinicio RESS ya nunca cambia un valor que hayas introducido. Haz una copia antes de borrar las pestañas (*Ajustes > 7. Datos* > **Copia de seguridad**) y comprueba después una vez que todos los valores en *Ajustes* son correctos, sobre todo el límite de conexión, las potencias, la capacidad de la batería y las fórmulas. La build 73 podía rellenar valores predeterminados en un arranque lento; si siguen ahí, vuelve a introducir los tuyos |
| build 73 | ¿Ya se usan fórmulas para 2027 cuando todavía es 2026? Pon tus fórmulas de 2026 en los campos normales (*Ajustes* > columna 2) y las de 2027 en *Fórmulas a partir de una fecha*, con el 1 de enero de 2027. Después recalcula con *Corregir importes en Estadísticas* los días calculados con fórmulas incorrectas |
| build 73 | No tienes que rellenar nada. Importa en un momento en que la batería y el coche no estén cargando. Tras el primer arranque RESS obtiene enseguida los precios de hoy y de mañana, también a última hora de la noche. A partir de entonces se conservan cuando Node-RED se reinicia |
| build 73 | Hay un nuevo módulo de acceso, 1.5.1. Con el anterior (1.2.8) las copias, la importación y la copia en la tarjeta SD siguen funcionando; solo el registro y los gráficos de carga del coche no van entonces a la tarjeta. El panel abre solo *Ajustes* con la ventana *Nuevo módulo de acceso*: haz clic en **Instalar desde el panel** y después apaga y vuelve a encender Node-RED una vez en el GX |
| build 73 | *Carga completa semanal* está desactivada. Si quieres que la batería se equilibre cada semana, actívala en *Ajustes* > columna 4 y elige un día preferido |
| build 72 | **Si tienes la pestaña *Victron custom laadplanner*, elimínala después de importar.** RESS ejecuta ahora él mismo el temporizador de carga; un temporizador en marcha continúa. Mientras la pestaña antigua siga ahí, RESS no hace nada con el temporizador y la página *Cargador VE* lo indica |
| build 72 | Hay un nuevo módulo de acceso, 1.5.1. El panel abre solo *Ajustes* con la ventana *Nuevo módulo de acceso*: haz clic en **Instalar desde el panel** y después apaga y vuelve a encender Node-RED una vez en el GX. Sin ello no puedes crear, restaurar ni importar copias; todo lo demás sigue funcionando. Si no usas el módulo de acceso, no tienes que hacer nada |
| build 72 | *Estadísticas* muestra ahora importes. Para los días anteriores RESS obtiene él mismo los precios y calcula con tus fórmulas actuales; empieza unos minutos después del arranque. Si no se consigue para un día, solo ves kWh |
| build 72 | **Alrededor del 1 de enero de 2027:** tus propias fórmulas no cambian solas. Si para ti termina la devolución del impuesto eléctrico por la inyección, quítalo de las dos fórmulas de venta (*Ajustes* > columna 2) y comprueba el importe del impuesto |
| build 71 | Ver las líneas anteriores |
| build 70 | Actualiza también el módulo de acceso, ver las líneas anteriores. No tienes que ajustar nada más. Un horario de carga que todavía no se ha iniciado con *Iniciar temporizador* se descarta; un temporizador o una sesión de carga en marcha continúa sin más. Actualiza cada navegador abierto con Ctrl+F5 |
| build 69 o anterior | Actualiza el módulo de acceso a la versión 1.5.1: *Ajustes > 5. Acceso* > *Actualizar el módulo a 1.5.1*, y después apaga y vuelve a encender Node-RED una vez en el GX. Sin ello no puedes crear ni importar copias. La ventana *Primera instalación* no aparece: tus ajustes siguen vigentes. *Ajustar automáticamente* del rendimiento del sistema está desactivado |
| build 68 o anterior | Ahora hay un interruptor principal *RESS AAN/UIT* (encendido/apagado) en la pestaña *0. Toegang*. Tras la actualización está encendido |
| build 62 o anterior | Si usas el módulo de acceso, actualízalo también a la versión 1.5.1, ver el [capítulo 6](#6-módulo-de-acceso-inicio-de-sesión-opcional) |
| build 60 o anterior | La planificación continúa ahora de un día a otro. *Diferencia mínima de bloque* y el número máximo de cuartos por ciclo ya no existen |

Los campos nuevos reciben solos un valor por defecto. Después de actualizar, comprueba en *Ajustes* si te conviene.

**Volver a la build anterior:** haz los pasos 3 a 7 con el archivo `RESS-Node_Red-Dashboard` anterior. Está en el historial de la carpeta `flows/`, o usa
tu copia de seguridad si no tienes flows propios. La build 68 o anterior siempre enciende RESS. Hasta la build 77 incluida, el archivo de los flows se llama `alle-flows_buildN_….json`.

**Después de una actualización de Venus OS** se conservan los flows, los paquetes y los ajustes. Solo se restablece la contraseña root; solo la necesitas para SSH.

## 5. Junto a flows propios o un panel propio

RESS puede funcionar junto a tus propios flows. Haz siempre primero una copia de seguridad.

- **Los flows propios que controlan lo mismo deben estar desactivados:** la consigna de red, el SoC mínimo, los límites de carga y del inversor, Dynamic ESS y el cargador VE. Si no, trabajan unos contra otros.
- **Dashboard 2.0 propio** (`@flowfuse/node-red-dashboard`): las páginas de RESS aparecen en el mismo menú lateral que tus propias páginas. La dirección y el nombre de tu panel se mantienen.
- **Panel antiguo** (`node-red-dashboard`, dirección `/ui`): sigue funcionando al lado sin más.

**La primera vez:** sigue el capítulo 2. Como ya tienes nodos de Victron, aparece la pregunta *already exist*. Elige **View nodes…** e **Import selected** y deja las casillas como están.

**Actualizar:** en el paso 4 del capítulo 4, borra solo los nodos de configuración de RESS. Haz clic en ellos manteniendo Ctrl y pulsa Supr:

- las páginas Energiebeheer, Statistieken, RESS, Laadpaal, JK-BMS, Accugezondheid e Instellingen, y los grupos que les pertenecen;
- el tema *Victron ESS Thema* y el broker MQTT *Cerbo (localhost) app-koppeling*;
- el panel *Victron ESS Dashboard*, solo si no tiene páginas tuyas.

Deja *Victron Energy Client* y todo lo tuyo. Después, al importar, elige **View nodes…** e **Import selected**.

## 6. Módulo de acceso (inicio de sesión, opcional)

Sin este módulo, el panel funciona sin inicio de sesión para todos los que están en tu red. Con el módulo inicias sesión como Administrador (todo), Usuario (manejar, sin Ajustes) o
Invitado (solo ver). El propio GX lo controla, no solo el navegador. La última versión es la **1.5.1**, para cada build a partir de la 63.

**Desde el panel** (desde la build 70, sin contraseña root): *Ajustes > 5. Acceso* > **Instalar el módulo** o **Actualizar el módulo a 1.5.1** > *Instalar desde el panel*. RESS hace primero una copia
de los archivos existentes. Después apaga y vuelve a encender Node-RED una vez en el GX. En una instalación nueva este es el paso 1 de la ventana. El resto de este capítulo solo lo necesitas si eso falla o si quieres hacerlo tú mismo. El botón instala dos archivos: el módulo y el archivo de los códigos QR. Si más adelante solo falta este último, aparece el botón **Instalar el archivo QR**.

**Hacerlo uno mismo: primero acceso por SSH.** Sigue [Victron: root access](https://www.victronenergy.com/live/ccgx:root_access) para crear una contraseña root y activar *SSH on LAN*.

**Instalar**

1. Copia los dos archivos de la carpeta [`cerbo/`](cerbo/) al GX:

   ```sh
   scp cerbo/ress-toegang.js cerbo/ress-toegang-qrcode.js root@<dirección IP>:/data/home/nodered/.node-red/
   ```

2. En el GX, abre (o crea) `/data/home/nodered/.node-red/settings-user.js` y añade el módulo. Si ya contiene algo, déjalo y añade solo la línea con `require`.
   Si ya contiene `dashboard` o `functionGlobalContext`, tienes que combinarlos.

   ```js
   module.exports = {
       ...require('./ress-toegang.js'),
   };
   ```

3. Reinicia Node-RED: `svc -t /service/node-red-venus`, o desactiva y vuelve a activar Node-RED en el GX.
4. Si en *Ajustes > 5. Acceso* ya no aparece que el módulo de acceso no está instalado, funciona. Mientras el acceso esté desactivado, no cambia nada más.

**Ponerlo en uso** (después de la ventana *Primera instalación*, los pasos 1, 3 y 4 ya están hechos)

1. *Ajustes > 5. Acceso > Cuentas*: crea al menos un administrador, con un PIN de 4 a 8 cifras.
2. Opcional: *Actualizar Authenticator* > *Nuevo*, escanea el código QR con Google o Microsoft Authenticator y confirma con *Vincular*. Activa después *Activar Authenticator*.
3. Node-RED, pestaña *0. Toegang*: haz clic en **Toegang AAN** (acceso activado). Solo es posible cuando hay un administrador activo.
4. Activa **Pedir PIN** en *5. Acceso*.

**Actualizar:** con el botón en *5. Acceso*, o copia de nuevo `ress-toegang.js` y reinicia Node-RED. Las cuentas y los códigos se conservan; quien tenía la sesión iniciada debe iniciarla de nuevo.

**PIN olvidado** (desde el módulo de acceso 1.4.0). Inténtalo en este orden:

1. *¿Has olvidado tu PIN?* en la pantalla de inicio de sesión, con tu fecha de nacimiento y tu pregunta de seguridad. Un administrador solo puede hacerlo si el Authenticator está activado.
2. *Ya no me acuerdo*: un administrador crea entonces un PIN provisional para ti.
3. Mediante Node-RED, por ejemplo si el único administrador ha perdido el PIN. En la pestaña *0. Toegang*, haz clic en **Toegang UIT** (acceso desactivado). Abre el panel, ve a *Ajustes > 5. Acceso > Cuentas*, haz clic en ✎ junto a tu cuenta, introduce dos veces un PIN nuevo y haz clic en *Guardar*.
   Después haz clic enseguida en **Toegang AAN** (acceso activado) en Node-RED: mientras el acceso esté desactivado, cualquiera de tu red puede manejar el panel.

**Acceso de emergencia:** Node-RED, pestaña *0. Toegang*, **Toegang UIT** (acceso desactivado). Si no funciona, quita la línea con `require` de `settings-user.js` y reinicia Node-RED.
Borrar todo: elimina `ress-toegang.json` y reinicia. Más sobre el inicio de sesión en [7. Acceso](README.es.md#7-acceso).

**Ver demo en la pantalla de inicio** (opcional): copia también `demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html` a la misma carpeta del GX y ponle allí el nombre `ress-dashboard-demo.html`, sin número de build. Sin ese archivo no aparece el enlace. La demo solo muestra datos inventados y no puede acceder a tu panel.

## 7. Solucionar problemas

| Qué ves | Qué haces |
| --- | --- |
| *Unknown nodes* o *missing node types* al importar | Instala `@flowfuse/node-red-dashboard` ([capítulo 1](#1-preparación)) y haz clic otra vez en *Deploy* |
| Los nodos de Victron muestran *no config* o no están conectados | Arrastra un nodo de Victron a una pestaña, bórralo de nuevo y haz clic en *Deploy* |
| La ventana *Primera instalación* se queda en el módulo de acceso | Apaga y vuelve a encender Node-RED una vez en el GX. Si no ayuda, sigue *Hacerlo uno mismo por SSH* ([capítulo 6](#6-módulo-de-acceso-inicio-de-sesión-opcional)) |
| *Cannot GET /dashboard* | Comprueba el paquete y haz clic en *Deploy*. Si tienes un panel propio, usa su dirección |
| Las pestañas o páginas aparecen dos veces | Se ha importado con *Import copy*. Borra todas las pestañas y nodos de configuración de RESS e importa de nuevo ([capítulo 4](#4-actualizar-un-panel-ress-existente)) |
| No hay precios | Comprueba internet en el GX y usa *Probar* en *Ajustes > 6. API* |
| El cargador VE, el JK-BMS o la app queda vacío | Activa MQTT en el GX y comprueba que el aparato aparece en el menú del GX |
| Los inversores no siguen a RESS | Comprueba *Modo ESS en el GX* (columna 4), que Dynamic ESS está desactivado y que ningún otro flow controla también |
| *RESS está apagado* en cada página | Node-RED, pestaña *0. Toegang*: haz clic en **RESS AAN** (encendido) |
| Pantallas antiguas después de actualizar | Actualiza con Ctrl+F5, o cierra el panel y ábrelo de nuevo |

## 8. Datos, copia de seguridad y eliminación

Todo está en el GX en `/data/home/nodered/.node-red/`: `ess_dashboard_instellingen.json` (ajustes, token y claves), `ress_hoofdschakelaar.json`, `ress-toegang.json` (cuentas),
`ess_accu_gezondheid_a.json` y `_b.json`, y las carpetas `ress-statistieken/` y `ress-backups/`. Para una copia completa, copia estos archivos por SSH. No los compartas: contienen claves.
`ress_geheugen.json` también forma parte: contiene los precios, la planificación y las últimas notificaciones y avisos para después de un reinicio. No hace falta copiarlo; si falta, RESS lo vuelve a obtener todo.
Desde la build 75 `ress-statistieken/` contiene también los gráficos de carga del coche (`laden_AAAA-MM.jsonl`, unos pocos MB al mes como máximo). Con el módulo de acceso 1.3.0 también se copian por la noche a la tarjeta SD.

**Cuánto tiempo se conserva todo** (desde la build 78, con el módulo de acceso 1.5.0) se elige en *Ajustes > 7. Datos*. Por defecto 1 año en el Cerbo y 5 años en la tarjeta SD. Después se borra el mes más antiguo; del Cerbo solo cuando ese mes está en la tarjeta, y de la tarjeta antes solo si está llena al 90%. RESS nunca borra copias de seguridad.
La tarjeta guarda también lo que informa el coche mediante un dongle OBD2, en `ress-backups/auto/`, sin número de bastidor. La clave del lector y el número de bastidor están solo en `ress-toegang.json` y no van en una copia de seguridad: en otro Cerbo creas una clave nueva y vinculas de nuevo el dongle.

**Copia de seguridad de los ajustes** (desde la build 73): *Ajustes > 7. Datos* > **Copia de seguridad**. La guardas en el propio Cerbo (5 como máximo), en una memoria USB o tarjeta SD, o la descargas. Está cifrada con el PIN del Administrador.
La restauras desde la misma lista, o en otro Cerbo con **Importar**. Los archivos que exportaste con la build 70, 71 o 72 siguen siendo válidos.

**Los archivos que terminan en `.tmp`, `.kapot` u `.onleesbaar`** los crea RESS. `.tmp` es un archivo que se está escribiendo. Si un archivo no se podía leer, por ejemplo tras un corte de luz, RESS lo guarda como `.kapot` (estadísticas)
u `.onleesbaar` (ajustes) en lugar de escribir encima.

### Tarjeta SD para copias y para guardar tu historial (opcional)

Si hay una tarjeta SD en el GX, RESS guarda en ella cada noche una copia de tus estadísticas y puedes guardar allí copias de seguridad. El GX sigue siendo la fuente: todo funciona también sin tarjeta. Sirve una tarjeta microSD o microSDHC de hasta 32 GB.
El GX escribe entonces también sus propios registros VRM en la tarjeta, unos 25 MB al mes ([Victron](https://www.victronenergy.com/media/pg/Cerbo_GX/en/vrm-portal.html)).
Desde la build 74 RESS lleva también un registro en la tarjeta, en `ress-backups/logboek/`: unos 150 MB al año. Para ello hace falta el módulo de acceso 1.2.9. Lo abres en *Ajustes > 7. Datos* > **Registro**.

En una tarjeta con FAT o exFAT, tal como se compra, solo puede escribir el propio GX y RESS no. Por eso, prepárala una sola vez como ext4, con una carpeta propia para RESS.

> **Esto borra todo lo que hay en la tarjeta.** Después, un PC con Windows no puede leer sin más una tarjeta ext4; tus copias las descargas desde el panel.

1. Entra en el GX como root por SSH, ver el [capítulo 6](#6-módulo-de-acceso-inicio-de-sesión-opcional).
2. Pon la tarjeta en el GX y busca su nombre: `mount | grep /run/media`. Ves por ejemplo `/dev/mmcblk0p1 on /run/media/mmcblk0p1 type vfat`. Usa abajo exactamente ese nombre: otro nombre puede ser la memoria interna del GX.
3. Deja la tarjeta puesta y elige en el GX *Settings > VRM* > **Eject** para el almacenamiento. Comprueba con `mount | grep mmcblk0p1` que ya no aparece nada. Si te saltas este paso, verás *target is busy* o *is mounted*.
4. Formatea la tarjeta: `mkfs.ext4 /dev/mmcblk0p1`, y confirma con `y`.
5. Saca la tarjeta y vuelve a ponerla. `mount | grep mmcblk0p1` muestra ahora `type ext4`.
6. Crea la carpeta y dásela a Node-RED:

   ```sh
   mkdir -p /run/media/mmcblk0p1/ress-backups
   chown nodered /run/media/mmcblk0p1/ress-backups
   ls -ld /run/media/mmcblk0p1/ress-backups
   ```

   En la última línea aparece `nodered` como propietario.
7. En unos minutos *Ajustes > 7. Datos* > *Tarjeta SD* muestra *en uso*. Si antes habías retirado allí la tarjeta, haz clic en **Volver a usar la tarjeta SD**.

Los permisos están en la propia tarjeta, así que se conservan tras un reinicio, una actualización de Venus OS o al volver a ponerla. Otra tarjeta hay que prepararla de nuevo. RESS solo escribe en `ress-backups` y no toca nada más de la tarjeta.
Para una memoria USB vale lo mismo; se llama entonces, por ejemplo, `sda1`. Sacar la tarjeta: *Ajustes > 7. Datos* > **Retirar la tarjeta SD** y espera a *Puedes sacar la tarjeta*.

**Eliminar**

1. Node-RED, pestaña *0. Toegang*: haz clic en **RESS UIT** (apagado) y espera hasta que ponga *losgelaten* (liberado). El GX tiene entonces otra vez sus valores normales.
2. Borra las pestañas y los nodos de configuración como en los pasos 3 y 4 del [capítulo 4](#4-actualizar-un-panel-ress-existente) y haz clic en **Deploy**.
3. Si usas el módulo de acceso, quita la línea con `require` de `settings-user.js` y reinicia Node-RED.
4. Borra los archivos anteriores solo si ya no necesitas los datos.

## 9. Fuera de casa con una VPN (opcional)

En casa abres el panel directamente. Fuera de casa puedes hacerlo de forma segura con una VPN: una conexión protegida entre tu teléfono u ordenador y el GX. Con **Tailscale** en el propio GX no necesitas ningún aparato adicional.

> **Esto no forma parte de Venus OS ni es de Victron.** Victron trabajaba en su propia versión, pero ese proyecto se ha [cancelado](https://community.victronenergy.com/t/tailscale-update/32304). SetupHelper y TailscaleGX son obra de un usuario. Los instalas bajo tu propia responsabilidad. TailscaleGX funciona con Venus OS v3.86 (comprobado en diciembre de 2026). RESS también funciona sin ellos.

1. Crea una cuenta de Tailscale e instala la app de Tailscale en tu teléfono u ordenador. Inicia sesión allí.
2. Instala [SetupHelper](https://github.com/kwindrem/SetupHelper) en el GX. Descarga de esa página el archivo `venus-data-SetupHelperInstall.tgz` y no lo descomprimas. Ponlo en la carpeta raíz de una memoria USB recién formateada, conéctala al GX y reinicia el GX. Retira la memoria en cuanto vuelvas a ver la pantalla del GX. No uses para esto la tarjeta SD de RESS, porque tendrías que borrarla. También se puede instalar por SSH, los comandos están en la misma página.
3. Vuelve a la vista antigua del GX (*Classic UI*), porque los menús de SetupHelper y TailscaleGX solo están ahí. Conéctate al GX por SSH e introduce este comando: `dbus -y com.victronenergy.settings /Settings/Gui/RunningVersion SetValue 1`. Después abre `http://<dirección IP del GX>/gui-v1/` en una pestaña nueva del navegador. Con `SetValue 2` vuelves a activar más tarde la vista nueva.
4. En el GX, abre *Settings > Package manager*, abajo del todo en la vista clásica (*Classic UI*). Elige *Inactive packages* y luego `TailscaleGX`. Si [TailscaleGX](https://github.com/kwindrem/TailscaleGX) no aparece, elige *new* e introduce: nombre `TailscaleGX`, usuario `kwindrem`, versión `latest`. Después elige *Proceed*.
5. En el GX, ve a *Settings > General > Remote access via tailscale* y activa *Allow remote connections*. Este menú solo existe en la vista clásica (*Classic UI*). Para la vista nueva hay una página aparte, [VenusOS-TailscaleUI](https://github.com/florent1080/VenusOS-TailscaleUI), que solo funciona con ciertas versiones de Venus OS.
6. Abre el enlace que aparece en la pantalla y conecta el GX con **la misma** cuenta de Tailscale. Después el GX muestra su dirección de Tailscale.
7. En Tailscale, activa [*Disable key expiry*](https://tailscale.com/kb/1028/key-expiry) para el GX. Si no, tendrás que volver a conectar el GX pasado un tiempo, por defecto a los 180 días.
8. Activa Tailscale en tu teléfono u ordenador y abre `https://<dirección de Tailscale del GX>:1881/dashboard`.

- **App**: introduce la misma dirección en *Instellingen > Verbinding > VPN* (ajustes, conexión). La app usa MQTT, puerto 1883, u 8883 con TLS. MQTT debe estar activado en el GX.
- **No abras puertos en tu router.** No hace falta, y el GX quedaría accesible para cualquiera en Internet.
- **Tu PIN sigue siendo válido.** Una VPN no sustituye al [módulo de acceso](#6-módulo-de-acceso-inicio-de-sesión-opcional). Activa *Pedir PIN*, porque cualquier dispositivo con tu cuenta de Tailscale puede llegar al GX.
- **Después de actualizar Venus OS**, SetupHelper vuelve a instalar sus paquetes automáticamente. Comprueba después que la conexión funciona.
- **IP forwarding** en TailscaleGX puede quedar desactivado. Solo hace falta para llegar a otros aparatos de casa a través del GX, y consume capacidad de cálculo.
