[English](README.md) · [Nederlands](README.nl.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · **Español**

# Victron RESS – panel Node-RED para el Cerbo GX

Flows de Node-RED para un Victron Cerbo GX que pueden alternar entre **VRM Dynamic ESS (DESS)** y una planificación propia de
bloques de un cuarto de hora (**RESS**) basada en los precios por cuarto de hora de EnergyZero. Incluyen un panel (Node-RED Dashboard 2.0)
con seis páginas, una conexión con la [app RESS](https://github.com/Robje72/RESS-App) por MQTT, una página Cargador VE con temporizador y costes, y una página JK-BMS.

> **Nota:** este README describe <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Todas las capturas de pantalla son de las builds 78, 80 y 81, hechas con datos de ejemplo. Las partes que aún no están construidas se marcan como **(previsto)**.
>
> El panel está disponible en inglés, neerlandés, alemán, francés y español; las palabras de pantalla de este README son las españolas del panel. Las capturas muestran el panel en inglés. La versión principal de este README es la [inglesa](README.md).

> **¿Instalar o actualizar?** Sigue [INSTALL.es.md](INSTALL.es.md): de un GX vacío a un panel que funciona, actualizar un panel existente y el módulo de acceso.

### Demo en el navegador

[`demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html`](demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html) es el panel completo en un solo archivo. Descárgalo y ábrelo en un navegador; no hace falta instalar nada ni tener internet.

![Demo en el navegador](docs/readme/0c-demo.png)

- Los flows y pantallas reales de esta build funcionan en el navegador sobre una instalación simulada: una batería doméstica de 16 kWh, paneles solares, un cargador VE con coche y un JK-BMS. Los datos y precios son inventados y no se controla nada.
- Abajo reproduces un día soleado de verano: iniciar, pausar, acelerar (hasta 900×) e ir con el deslizador a cualquier momento, también hacia atrás.
- Todos los botones, los ajustes, la sesión de aprendizaje, el historial y la guía funcionan sobre la batería simulada, en cinco idiomas.
- Con **Simulación** cambias el tiempo, conectas el coche, activas 3 kW de consumo extra o ves el panel como Administrador, Usuario o Invitado.

### Últimos cambios

| Build | Cambios |
| --- | --- |
| 81 | **Planificación más tranquila**: por la noche las horas de inicio de la carga y la descarga cambiaban a veces cada pocos minutos entre cuartos de hora casi igual de caros. Ahora la planificación solo cambia si eso da suficiente ventaja en total, o si la batería corre el riesgo de vaciarse. El límite se ajusta con *Cambiar la hora de inicio desde* (*Ajustes* > 2), 0,02 € de serie. **Potencia de carga real**: la planificación calcula con lo que la batería alcanzó de verdad en los últimos 7 días, si es menos que la potencia ajustada. **Registro**: una línea cuando hay una carga prevista pero la batería no carga. **Conexión con la app**: el nuevo ajuste y la potencia de carga alcanzada |
| 80 | **Secuencia** (página *RESS*): una ventana con todos los cuartos de hora pasados de un día. En cada uno ves lo previsto y lo que ocurrió de verdad: modo, kWh de la batería, solar, consumo y SoC, con el motivo si fue distinto. Arriba están los totales y la diferencia de 7 días. **Aviso**: si 2 cuartos de hora previstos de carga o descarga fallan seguidos sin motivo conocido, aparece una ventana en todas las páginas. **Desajuste**: si el solar, el consumo, la carga o la descarga se desvía en el mismo sentido 5 de los últimos 7 días, recibes un aviso. **Paneles solares**: el rendimiento medido, ahora y un año antes. RESS no cambia ningún ajuste por ello. **Conexión con la app**: los avisos y la secuencia están listos para la app |
| 79 | **La batería vuelve a cargar según la planificación**: cuando un bloque de carga alcanzaba su objetivo y RESS le añadía después cuartos de hora, la batería no cargaba en esos cuartos nuevos. Está corregido (error desde la build 74). **Bloques de carga y descarga en la app**: los bloques pasados muestran los kWh medidos de verdad; a menudo ponía 0,0. **Copia de seguridad**: el nombre del archivo empieza ahora por `RESS-Backup` e incluye el nombre de la versión y el número de build. Las copias antiguas siguen sirviendo. **Módulo de acceso 1.5.1**, solo necesario para el nombre nuevo |
| 78 | **Ajustes**: cada parte se abre y se cierra con un clic, y se queda así mientras tengas la sesión iniciada. *Fórmulas a partir de una fecha* está ahora en una ventana. **Dispositivos externos** (nueva columna 9): por ejemplo, un ESP32 en tu bomba de calor o ventilación se anuncia solo, y tras vincularlo una vez RESS muestra lo que mide. **Nivel de batería del coche**: con un dongle OBD2 en el coche y un ESP32 como lector, RESS rellena él mismo *Batería al inicio* en la *Carga inteligente*. **Bono solar**: indica cuántos kWh al año paga tu comercializadora; después RESS calcula con la fórmula de venta normal. **Conservación**: eliges por separado cuánto tiempo se quedan los datos en el Cerbo y en la tarjeta SD, y ves cuándo estará casi lleno. El Cerbo solo borra un mes cuando también está en la tarjeta. **Estadísticas**: la leyenda muestra ahora también el total de cada tipo. **Teclado**: el menú lateral y el bloqueo piden una segunda pulsación que mantienes medio segundo; el *Registro* funciona con las flechas. **Obtener de VRM** muestra qué falla y desde qué fecha hay datos. **Acceso**: un archivo de códigos QR que falte se repone con un botón. **Flows**: todos los grupos están más juntos y ya no quedan fuera de la vista. **Módulo de acceso 1.5.0**; con un módulo anterior todo lo demás sigue funcionando. **Nombre de versión**: el panel se llama ahora Pre-release 1.0.0. El número de build sigue contando. El archivo con todos los flows se llama ahora `RESS-Node_Red-Dashboard_…_buildN_….json` |
| 77 | **Estadísticas**: los botones Ayer, Hoy, Mañana, Semana y Mes y la fecha de *Historial* siguen visibles al desplazarte hacia abajo. **Rendimiento de los inversores** (*Salud de la batería* > *Por mes*): cuánto queda al cargar y al descargar, por mes y por potencia. **Capacidad de batería** (*Ajustes* > 4) debe ser de al menos 1 kWh. Si todavía es 0, RESS no la cambia por sí solo: aparece un aviso y la batería queda en espera hasta que indiques el tamaño. **Limpieza**: *Diferencia mínima de bloque*, *Cuartos Descarga Máx. por Ciclo* y *Cuartos de carga máx. por ciclo* no hacían nada desde la build 61 y han desaparecido, igual que la antigua planificación por día. El resultado de la planificación no cambia. **Conexión con la app**: la app ve qué build está en marcha y recibe el rendimiento por mes. **Demo**: el número de build está en el nombre del archivo |
| 76 | **Carga inteligente sin interrupciones**: el coche empieza en el mejor momento y sigue cargando hasta el objetivo. En los cuartos de hora más caros baja a 6 A en vez de apagarse, para que el coche siga despierto. El equilibrado tras el 100 % también va a 6 A. **Cargador de nuevo en Apagado**: cuando termina la carga, el *Modo temporizador* vuelve solo a *Apagado*. La carga prolongada tampoco se detiene ya demasiado pronto cuando el cargador indica *Cargado*. **Copia ofrecida**: en una instalación nueva o en un Cerbo restablecido, RESS pregunta si quieres restaurar una copia encontrada y después si también puede recuperar tu historial de la tarjeta SD. **¿Has olvidado tu PIN?**: con tu fecha de nacimiento y una pregunta de seguridad eliges tú mismo un PIN nuevo. Si ya no los recuerdas, los administradores reciben un aviso y crean un PIN provisional. **Abrir fuera de casa**: explicación de una VPN con Tailscale. **Módulo de acceso 1.4.0**; con un módulo más antiguo (desde 1.2.8) lo demás sigue funcionando |
| 75 | **Sustituye a la build 74.** **Tus ajustes se mantienen**: al importar y tras un reinicio RESS nunca cambia un valor que has introducido. **Fórmulas a partir de una fecha** (*Ajustes* > columna 2): introduce por adelantado las fórmulas para 2027; entran en vigor solas el día que elijas. **Corregir importes**: si tus fórmulas eran incorrectas, RESS recalcula los importes en *Estadísticas*, solo cuando haces clic. **El ajuste automático** se puede desactivar para *Consumo nocturno* y para la *Duración máxima de carga al 100% de SoC*. **Batería doméstica**: la carga adicional hasta la tensión más alta solo empieza a partir del porcentaje que elijas, 100 % por defecto. **Cargador VE**: la carga ya no se detiene demasiado pronto con el estado *Cargado*. El coche solo ha terminado cuando casi no pide corriente durante 5 minutos, y tras el 100 % puede seguir cargando para equilibrar sus celdas (60 minutos como máximo por defecto). Si no empieza, RESS lo intenta varias veces más. Si carga más despacio de lo elegido, se indica el motivo. **RESS**: la barra de bloques muestra en rosa cuándo carga el coche. **Historial**: un gráfico de la potencia de carga del coche cada 10 segundos. **Módulo de acceso 1.3.0**; con un módulo anterior (desde 1.2.8) las copias y la tarjeta SD siguen funcionando |
| 74 | **Los precios de mañana** se vuelven a obtener solos, a cada hora en punto de 13:00 a 21:00 inclusive; después puedes pedirlos tú mismo con *Recalcular Precios y Bloques Ahora*. **Reinicio**: precios, previsión solar, modo manual y avisos se conservan cuando Node-RED se reinicia. **Vigilante**: si faltan precios o la previsión solar, lees por qué, cuándo lo vuelve a intentar RESS y qué hace la batería mientras tanto. **Carga completa semanal** (*Ajustes* > columna 4, desactivada por defecto): una vez por semana al 100 % para equilibrar las celdas, el día que elijas. Si ese día es caro y no hay ninguna carga prevista, RESS lo aplaza, y ves por qué. **Registro en la tarjeta SD**: lo que RESS planificó, hizo y avisó, para consultar y descargar por día. **Estadísticas**: una carga del coche planificada e iniciada cuenta en la previsión, y el *Historial* empieza cerrado. **Corregido**: con varios bloques de carga en un día cada bloque tiene su propio objetivo, y la *Carga inteligente* solo llama estimado a un precio cuando lo es. Módulo de acceso 1.2.9 (solo necesario para el registro) |
| 73 | **Importes en Estadísticas**: cada ficha muestra ahora también lo que costó o aportó, con el precio medio por kWh, para Ayer, Hoy, Mañana, Semana y Mes. **Copia de seguridad** (antes *Exportar*): guarda hasta 5 copias en el Cerbo, o en una memoria USB, tarjeta SD, ordenador o teléfono, y restáuralas desde la misma lista. **Tarjeta SD**: cada noche una copia de tu historial, una ventana si algo va mal o la tarjeta está al 75%, y *Retirar la tarjeta SD* para sacarla con seguridad. **Temporizador integrado**: el flow separado *Victron custom laadplanner* ya no hace falta. **Carga inteligente** muestra en cada modo del temporizador solo lo que necesitas, igual que la app. **Tarifas 2027**: nuevas fórmulas por defecto sin impuesto eléctrico en el vertido; tus propias fórmulas no cambian. **Más seguro**: los archivos ya no se dañan si se va la luz al escribir, y cada orden de la app que instala o guarda algo exige un Administrador. Instala el módulo de acceso 1.2.8 (ventana en el panel) |
| 72 | **Importar** está ahora en las tres pantallas de la primera instalación y, hasta que un Administrador inicie sesión por primera vez, también en la pantalla de inicio de sesión. Ves cada diferencia por separado, o *Sin diferencias*, y no cambia nada hasta *¿Estás seguro?* y *Continuar*. **Nuevo módulo de acceso**: en cuanto una build trae un módulo más nuevo, el panel abre *Ajustes* con una ventana para instalarlo. **Carga inteligente**: *Iniciar temporizador* justo después de un cambio calcula primero y luego empieza con los valores nuevos. **Conexión con la app**: también se puede importar en un Cerbo que todavía no tiene Administrador. **Módulo de acceso 1.2.7** |
| 71 | **Más rápido**: la planificación calcula unas veinte veces más rápido, con el mismo resultado. Los botones y las horas vuelven a responder al momento; el mensaje *El Cerbo no responde* solo aparece si el Cerbo de verdad no responde. **Cargador VE**: el *Modo temporizador*, las horas, 10 o 16 A y los datos de carga inteligente solo se guardan al pulsar *Iniciar temporizador*. Si no inicias, todo vuelve a los valores predeterminados en cuanto cambias de página o la actualizas. *Guardado* aparece al momento y los mensajes son más grandes y están en el centro de la pantalla. **Gestión de energía**: en espera, *Modo activo* muestra cuándo empieza la próxima carga o descarga. **Estadísticas** pasa sola al nuevo día a medianoche. Los **Ajustes** se rellenan solos tras perder la conexión, y solo puedes guardar cuando los campos están llenos. Al recargar, los datos anteriores aparecen al instante |
| 70 | **Primera instalación**: un Cerbo vacío empieza con una ventana en tres pasos (módulo de acceso, Administrador con PIN, inversores y conexión). Hasta entonces la batería está en espera y las demás páginas siguen cerradas. **Ajuste rápido** (Ajustes > 1): RESS reconoce los inversores en el Cerbo y calcula el límite de conexión y las potencias. **Exportar e importar** (Ajustes > 7): todos los ajustes en un archivo, cifrado con el PIN del Administrador. El **módulo de acceso 1.2.6** se puede instalar o actualizar desde el panel; la pantalla de inicio tiene *Ver demo*. El **rendimiento del sistema** de los paneles se ajusta solo (interruptor, Ajustes > 6). **Más rápido**: todas las páginas se cargan de antemano tras iniciar sesión, cada página muestra *Cargando…* mientras no hay nada, y el Cerbo calcula menos. **Cargador**: cada clic muestra que ha llegado, y por qué algo no es posible. **Recalcular Precios y Bloques Ahora** muestra una ventana con el resultado. **Estadísticas**: la flecha izquierda/derecha solo cambia el periodo; Red es rojo en los gráficos del Historial, verde en la producción solar. El final del día es 00:00 en todas partes, cada cuarto de espera tiene su propia línea y el botón de cerrar sesión muestra el rol. **Enlace con la aplicación**: primera instalación, ajuste rápido, exportar, importar y rendimiento del sistema; los cuartos de carga previstos ya no muestran 0 kWh; sin planificación antigua con RESS apagado |
| 69 | **Interruptor principal RESS** (Node-RED, pestaña 0. Toegang, grupo superior): apaga todo el panel con todas sus funciones. RESS libera bien los inversores y lo comprueba, Victron controla la batería por sí mismo y las estadísticas siguen midiendo. La pantalla muestra entonces si Dynamic ESS está activado y las cifras de hoy. **Planificación**: RESS guarda siempre bastante para la casa hasta la próxima carga, mira para eso 48 horas adelante y muestra, después del último precio conocido, una planificación provisional con precios medios. **Sesión de aprendizaje**: mientras se prueba la batería, todos los demás botones de todas las páginas están en gris, con una explicación al hacer clic; si el coche se está cargando, la sesión no empieza. **Ajustes > 8. Actualización**: los mismos tiempos para el panel y la app, con el consumo de ambos. **Conexión con la app**: la línea prevista de la batería vuelve a ser correcta, y la app recibe el estado del interruptor principal, la sesión de aprendizaje y la planificación provisional. **Estadísticas**: la temperatura exterior se guarda por cuarto de hora para más adelante |
| 68 | **Ajustes > 8. Actualización** (columna nueva): elige con qué frecuencia se actualizan cada página, la app y la previsión solar, con el consumo de datos medido por opción y un total del día. *Actualizar solo la página abierta* está activado por defecto y ahorra unos dos tercios de los datos de un panel abierto. **Carga inteligente** sigue activa tras reiniciar Node-RED, y el temporizador de la app ya no puede alterar una sesión en marcha. **Estadísticas > Mañana** indica ahora si aún faltan los precios, si la planificación se está calculando o si la diferencia de precio es demasiado pequeña para un ciclo. **Conexión con la app**: ver y manejar la carga inteligente, cada día de History, la previsión de hoy y mañana, el solar a la batería por cuarto de hora, Salud de la batería con la sesión de aprendizaje (planificar, iniciar y ajustar con el PIN de un administrador) y Actualización. Para verlo en la app hace falta una actualización de la app. **README**: capturas en inglés e imágenes nuevas |
| 67 | **Salud de la batería**: página nueva que cabe en una sola pantalla de PC, con los pasos, los costes y un gráfico de potencia, corriente y tensión medidas por los inversores. La sesión de aprendizaje descarga a plena potencia (*Descarga día máx*) y carga tan rápido como se permita en ese momento. A elegir *La más rápida*, *La más barata* o *Empezar ahora*; el tiempo sin reserva sale en rojo. **Carga inteligente**: el porcentaje previsto es ahora correcto a 10 A y a 16 A, también antes de empezar. **RESS**: cuartos de hora medio amarillos cuando el sol va a la batería. **Estadísticas**: orden *Ayer, Hoy, Mañana*; *Mañana* está en gris hasta que se conocen los precios; en *Historial* solo hay una parte abierta a la vez. **Ajustes**: la columna 1 vuelve a caber en pantalla (explicación detrás del **?**), los campos calculados tienen un fondo claro. **Menú lateral**: *Bloquear* y *Cerrar sesión* también con las flechas. El manual es tan ancho como una columna de Ajustes. Últimas traducciones añadidas, también de los avisos |
| 66 | **Traducciones completadas**: *Estadísticas > Historial* aparece ahora por completo en el idioma elegido (también la fecha, los gráficos y las tablas en un teléfono), igual que las etiquetas *Batería*, *Inversores*, *Red*, *Control externo (ESS)*, *Espera Manual* y el título del análisis de batería en Gestión de energía, y los días y la línea de fuente en Estadísticas. **Cargador VE en un teléfono**: el botón *Carga inteligente* y los demás modos del temporizador caben en la pantalla |
| 65 | **Guía en el panel**: el **?** a la derecha de la barra superior abre un panel con ayuda por página (la parte se señala en la pantalla), guías con *Guíame paso a paso*, mensajes, teclas y un buscador. Cada campo de Ajustes tiene un **?** con una explicación, el valor actual, el predeterminado y los límites. En cinco idiomas. **Salud de la batería** (página nueva): salud, capacidad, rendimiento y resistencia interna de la batería doméstica, medidos con una *sesión de aprendizaje* (una vez del todo llena y vacía a potencia fija) y de forma continua por mes. **Conexión con la app**: el plan contiene también la producción solar prevista por cuarto de hora (`zon`, kWh). **Traducciones**: el modo de espera se llama igual en todas partes. La carga inteligente cabe ahora en un teléfono |
| 64 | **Carga inteligente con perfil de coche** (Cargador VE, modo de temporizador *Carga inteligente*): planifica el coche junto a la batería doméstica en los cuartos de hora más baratos hasta *Listo a las*, con perfiles de coche (nombre, capacidad útil, pérdida que se aprende con el tiempo), *Batería al inicio*, *Cargar hasta* y la elección *10 A junto a la batería doméstica* o *16 A, prioridad coche*; el sol cuenta como gratis. Resumen, gráfico y periodos de carga; propuesta *usar la batería doméstica para el coche* cuando compensa; con poco tiempo, una ventana con 16 A, una hora de fin más tarde o *Iniciar de todos modos*. El coche, el nivel inicial y el objetivo también valen para Inicio/parada y la propuesta de carga. **Control de la batería mientras carga el coche**: en espera la consigna pasa al límite de conexión y la corriente de carga máx. DVCC a 0 A (la batería no carga ni se descarga en el coche), salvo con excedente solar; al descargar, el inversor se limita a la potencia prevista. **Historial** en Estadísticas: revisar cualquier día con un calendario, totales y partes desplegables (batería doméstica, coche, consumo doméstico, sol, red, precios de la electricidad, datos de batería y notificaciones). **Gestión de energía > Modo Activo**: una línea propia por dispositivo (batería doméstica, cargador VE, producción solar), también en reposo. **Plan de (des)carga (en vivo)**: los próximos cuartos de hora de carga y descarga, desplegable. **Gráfico RESS**: el SoC real como línea continua en el tiempo transcurrido. **Precio de la energía en la batería**: media ponderada de lo cargado (antes era el precio de un cuarto de hora). **Objetivo de carga sin descarga** eliminado. **Teclado**: 2x rápido flecha derecha bloquea el panel; **?** a la derecha de la barra superior con todas las teclas. Estadísticas *Mañana* a veces se quedaba *ocupado*; corregido. Número de build en la pantalla de inicio de sesión (con el módulo de acceso 1.2.4) |
| 63 | **Suficiente para la casa tras la descarga**: la planificación continua fija por ciclo el SoC en el que se detiene la descarga a la red (el límite inferior), y el control ahora lo respeta (hasta la build 62 el control repartía toda la energía por encima del *SoC mínimo de descarga*, incluido lo que el planificador había guardado para la casa). Se tiene en cuenta el consumo doméstico durante la descarga. Nuevo en Ajustes > 1: **Margen consumo doméstico** (por defecto 10%) y el interruptor **Guardar siempre suficiente para la casa** (por defecto desactivado; activado = tras la descarga siempre suficiente para el consumo previsto hasta la siguiente carga, aunque verter rinda más). Se muestra en *Planificación (continua)* (p. ej. *23% = 3,9 kWh para la casa hasta vie 01:15*) y en el análisis de batería (*Tras la descarga*). **Cuartos de hora de carga**: el planificador contaba con la potencia de carga menos el consumo doméstico y menos el rendimiento, mientras que la batería recibe toda la potencia de carga (la casa se alimenta de la red); por eso planificaba de 2 a 4 cuartos de hora de carga de más, también en horas más caras. Ahora: toda la potencia de carga, menos solo si el límite de conexión menos el consumo doméstico es más ajustado; sin cuarto de hora de carga aparte para el último tramo hasta 100%. **Obtener precios**: los precios de mañana solo a partir de las 13:00, cada hora en punto hasta las 21:00; después un intento más a las 06:00 y si hace falta uno a las 13:00 (ver [Obtener precios](#obtener-precios)). Ya no hay ronda a las 16:30 ni repetición cada 15 minutos. **App**: la lista de cuentas se envía de nuevo a la app tras cada cambio (antes solo al arrancar Node-RED) |
| 62 | **Inicio de sesión en la app con Authenticator antes del PIN** (con el módulo de acceso 1.2.3 y la build de app 75 o posterior): la pestaña 6.0 pasa el `bewijs` (prueba) del Cerbo a la app con `alleenCode`; así el código ya no tiene que ser válido al introducir el PIN (5 minutos). Por lo demás igual que la build 61 |
| 61 | **Planificación continua**: los ciclos ya no se planifican por día natural sino sobre una sola línea de tiempo desde ahora hasta el último precio conocido (hoy y mañana), a partir del SoC actual. Por cada cuarto de hora el planificador elige carga, descarga o espera con el mayor rendimiento; la medianoche no influye (la carga puede ir de 23:00 a 06:00, por ejemplo), la carga y la descarga no tienen que ser contiguas (cuartos de hora de espera entre medias), cada descarga (parcial) va seguida de la carga más barata y cada carga (parcial) de la descarga más cara. Descarga solo si el margen del ciclo es al menos la diferencia mínima de ciclo y al menos 1 kWh. Se incluyen las previsiones de sol y consumo. *Objetivo de carga sin descarga* se mantiene: si la batería no supera ese objetivo en las próximas 24 horas y no hay descarga, cargar en los cuartos de hora más baratos entre 00:00 y 09:00. Se recalcula cada 5 minutos; el cuarto de hora en curso se mantiene. **Gestión de energía**: *Planificación (continua)* con todos los ciclos en una tabla (Carga, Descarga, Valle, Pico, Margen, SoC), por ciclo en pantallas estrechas. **Gráfico RESS**: corchetes de ciclo sobre el gráfico y el SoC previsto como línea punteada. Correcciones: bloque de carga no ejecutado porque se solapaba un bloque de espera de otro ciclo |
| 60 | **Previsión en Estadísticas**: con *Hoy* la hora actual y las siguientes aparecen rayadas y son por tanto una previsión, con el SoC previsto como línea azul punteada desde el SoC actual. Sol según la previsión solar, consumo = media del mismo cuarto de hora de los últimos 7 días, carga/descarga de la batería según la planificación RESS más el excedente o déficit. Nuevo botón **Mañana**: todo el día como previsión, con la red por hora. **ESS**: bajo la estimación del SoC mín. *Sol previsto: hoy aún X kWh · mañana Y kWh*. **App**: las estadísticas de las mediciones propias van a la app por MQTT (`robosoft/ress/statistieken/kwartieren` y `/dagen`), así la app ya no necesita las estadísticas de VRM |
| 59 | **Estadísticas en el propio Cerbo**: cada 5 segundos el flow mide red, sol, batería, cargador VE y SoC y guarda los flujos de energía por cuarto de hora (como VRM) en un archivo mensual en el Cerbo. La página Estadísticas usa por defecto estas mediciones propias, también sin internet ni token VRM; VRM para periodos sin mediciones propias. **Nueva columna 7. Datos**: fuente (Cerbo o VRM), *Revisar hasta* (1 mes a ilimitado, por defecto 1 año), *Almacenamiento máximo* (10 a 100 MB, por defecto 25 MB; por encima se borra el archivo mensual más antiguo), el almacenamiento usado, previsto y libre, y *Obtener historial de VRM*. **Red por cuarto de hora** (fuente VRM): los cuartos de hora sin valor VRM entre el primer y el último cuarto de hora completado se dibujan como 0, así que ya no hay huecos. **ESS**: los interruptores Dynamic ESS y Bono solar están delante del nombre |
| 58 | **ESS**: animación de batería más pequeña (300 px), el texto de la izquierda ya no se mete bajo la batería. **Código Authenticator no de nuevo en 1 hora**: tras un código correcto el Cerbo lo recuerda para ese navegador y esa cuenta; cerrar sesión y volver a entrar o desbloquear en la hora siguiente a la última actividad solo pide el PIN. Otro dispositivo, otra cuenta o más de 1 hora inactivo = de nuevo el código. Además: las acciones en 5. Acceso (como borrar un código QR) y el inicio de sesión salían *Rechazadas* cuando el panel se abría por el proxy https del Cerbo (puerto 1881), Tailscale u otro puerto; el Cerbo ahora mira lo que indica el propio navegador (Sec-Fetch-Site). **Nueva columna 6. APIs**: la fuente de los precios de la electricidad es configurable (plantilla de URL, formato de fecha, intervalo, clave, campos, unidad, detección de "aún no disponible"; por defecto EnergyZero, exactamente el comportamiento hasta ahora) con Probar, Guardar y Predeterminado. El campo *URL fuente de precios* pasa aquí desde la columna 4. **Previsión solar** (Meteoserver, con clave propia): se obtiene cada 1 a 6 horas, con la producción prevista por hora según orientación, inclinación, Wp y rendimiento. Se necesita el módulo de acceso 1.2.2 en el Cerbo (1.2.2: el inicio de sesión y las acciones de administrador también funcionan por el proxy https del Cerbo, puerto 1881, y por Tailscale) |
| 56 | **Rol Usuario**: junto a Administrador e Invitado; un usuario ve y maneja, pero no puede abrir Ajustes (opción de menú oculta, el Cerbo rechaza las acciones). **Solicitar acceso**: enlace en la pantalla de inicio (interruptor *Permitir solicitudes de acceso* en 5. Acceso, por defecto desactivado) con nombre, PIN dos veces y una explicación; la solicitud aparece arriba en la ventana Cuentas con Aprobar (Invitado, Usuario o Administrador) y Rechazar, también desde la app. **App**: inicio de sesión por MQTT (`accounts/inloggen`) con PIN y, para administradores, el código Authenticator, cambiar el propio PIN (`accounts/pincode`), lista de cuentas con solicitudes y roles. Se necesita el módulo de acceso 1.2.0 en el Cerbo |
| 55 | **Bloquear y Cerrar sesión**: abajo en el menú lateral, bajo Ajustes, los botones *Bloquear* (azul) y *Cerrar sesión* (rojo, con *¿Estás seguro?* Sí/No). Bloqueado = solo el PIN del mismo usuario, sin elegir cuenta; bloqueado más de 1 hora = primero también el código Authenticator. En *5. Acceso* la opción *Bloquear automáticamente tras* 5, 10, 15, 30 o 60 minutos o nunca; un panel invisible (ordenador bloqueado, otra pestaña, suspensión) cuenta como sin actividad. Ajuste también en la pestaña *0. Toegang*. Se necesita el módulo de acceso 1.1.0 en el Cerbo. Gráfico RESS: etiqueta *Ahora HH:MM* más abajo, bajo el texto de arriba a la izquierda |
| 54 | Conexión con la app: los kWh por cuarto de hora en la planificación para la app son ahora la **energía prevista** (pasado según el SoC medido, descarga según el plan de descarga en vivo o el SoC previsto por cuarto de hora, cuartos de hora de reserva 0, carga a plena potencia hasta el SoC objetivo, con el rendimiento ajustado) en lugar de la potencia máxima del inversor × 15 min. La ventana *Bloques de carga y descarga* de la app mostraba por eso más kWh de los que caben en la batería. Análisis para la app: *Aún no publicado* en lugar de una línea DETENIDO con huecos |
| 53 | **Acceso**: inicio de sesión con cuentas (Administrador o Invitado, máx. 10) y PIN, código Authenticator para administradores, invitados solo ver (comprobado en el Cerbo). Nueva pestaña *0. Toegang* (interruptor principal, por defecto DESACTIVADO) y columna *5. Acceso* en Ajustes con las ventanas Cuentas y Authenticator. Solo funciona con el módulo de acceso en el Cerbo (carpeta `cerbo/`). Ajustes: siempre 4 columnas a la vista, flechas arriba a la derecha con las columnas fuera de la vista, también con flecha izquierda/derecha. Gestión de cuentas para la app por MQTT (`robosoft/ress/accounts/*`). Análisis de batería: *mañana: aún no publicado* en lugar de una línea roja DETENIDO con huecos |
| 52 | Potencia de la batería en color en la línea de estado (rojo saliendo de la batería, verde entrando), *Carga* en verde y *Descarga* en rojo. Precios por cuarto de hora aún no publicados: se recurre a precios por hora, reintento cada 15 min hasta las 21:00, con un aviso rojo bajo el gráfico en RESS. Teclado: flecha izquierda/derecha recorre los ciclos (Gestión de energía) y los periodos (Estadísticas); 2x rápido izquierda abre/cierra el menú lateral (arriba/abajo para elegir, Intro para abrir, Esc para cerrar). Estadísticas: orden fijo en leyenda y barras, *SoC* en todas partes. Plan de descarga siempre 5 líneas; sin plan en vivo la siguiente descarga prevista |
| 51 | La previsión junto a la batería ahora también se muestra al cargar (cuándo se alcanza el SoC objetivo del bloque de carga) y al descargar (cuándo se alcanza el SoC mín.) |
| 50 | Menú: *ESS energiebeheer* pasa a ser **Gestión de energía**, *Planning en tarieven* pasa a ser **RESS**; flecha arriba/abajo recorre las páginas. Gestión de energía en dos columnas sin espacio vacío (izquierda estado, planificación del día y abajo el botón *Recalcular Precios y Bloques Ahora*; derecha controles y análisis de batería). Planificación del día: cuartos de hora pasados en gris, el actual o el siguiente en blanco; Valle, Pico y Margen en una línea en la cabecera. Plan de descarga: como máximo 5 cuartos de hora desde ahora, con el SoC al inicio de cada cuarto de hora (Cuarto, SoC, Energía, Potencia, Precio, columnas iguales). Últimas notificaciones: 5, con *Más ›* para una ventana con las últimas 25. Estimación del SoC mín. con fecha y hora (DD-MM-AAAA HH:MM) y *Actualizado a las* |
| 49 | Nueva página *Estadísticas* (menú 2), como en la app: Hoy, Ayer, Semana o Mes a partir de las estadísticas de VRM, con totales, energía por hora o día y la red por cuarto de hora o día; junto a *Ahora* la potencia de red en vivo. Animación y estado de la batería como en la app: la carga llena la barra siguiente y se desvanece, la descarga vacía; *Carga* en rojo, *Descarga* en verde, *Inactivo* en naranja (antes *Reposo*). En espera solo a partir de 750 W entrando o saliendo de la batería |
| 48 | Gestión de energía ESS: en espera, a la derecha de la batería, una estimación de cuándo se alcanza el SoC mín. (*Con este consumo se alcanza el SoC mín. del 10% hacia las 06:00*), recalculada cada 5 minutos. Texto del análisis de batería: *Ningún plan de descarga activo (empieza tras el bloque de carga)*. La ubicación por defecto es ahora Groninga (Grote Markt); guarda tu propia ubicación en Ajustes > 3. Explicaciones obsoletas (*Fusionado desde…*, números de flow antiguos) eliminadas de los flows |
| 47 | Planificación: si descargar con un bloque de carga hasta el SoC máx. no es rentable, el bloque de carga se acorta hasta que lo sea (objetivo de carga más bajo, p. ej. 88%; número de cuartos de hora de descarga ajustado a la energía cargada). Control de descarga en vivo desde el final del bloque de carga, recalculado cada 5 minutos; la energía extra (sol) va a *cuartos de hora de reserva*. Líneas valle-pico también con solo carga |
| 46 | Gráfico *Planning en tarieven*: arriba a la izquierda la *diferencia valle-pico mínima necesaria*; por ciclo dos líneas grises punteadas desde el cuarto de hora de carga más barato hasta el de descarga más caro, con la diferencia valle-pico (verde = suficiente para un ciclo, rojo = insuficiente) |
| 45 | Gestión de energía ESS: el arco de SoC se sustituye por la animación de batería de la app (carga/descarga parpadean), con *SoC* y *Capacidad* a la izquierda. Los botones muestran la duración ajustada. JK-BMS: *Salud (SoH)*, ID de producto y número de serie añadidos, texto JK-BMS en Resumen y *Todos los valores recibidos* eliminados. Bloque de carga sin descarga: periodo contiguo más barato en las primeras 9 horas del día (antes: alrededor del cuarto de hora más barato, que a veces caía tarde por la noche) |
| 44 | Ajustes reorganizados: unidades a la derecha dentro de los campos, *Consigna de red* (solo lectura) junto a carga/descarga máx., IVA junto a Impuesto eléctrico, *Cuartos de carga máx.* a la columna 2. *Consumo nocturno* y *Modo manual: duración* ajustables. Nuevo: *Objetivo de carga sin descarga* (por defecto 50%). Sin planificación de descarga se carga igualmente cada día, hasta ese objetivo; después espera hasta la siguiente sesión de carga. Descarga con sol: la potencia solar se suma a la potencia de batería prevista. *Cuartos de descarga máx.* 0 = sin límite |
| 42–43 | Un bloque de carga cada día, también cuando descargar no es rentable (hasta 50%); incluido en la build 44 |
| 41 | Conexión con la app: texto de recarga final en el estado, consumo nocturno y CVL en los ajustes para la app |
| 40 | Carga limitada mediante la **corriente de carga máx. DVCC** (el Cerbo ignora *MaxChargePower* cuando DVCC está activo). Página JK-BMS compacta para bus CAN |
| 39 | Corrección de carga; el consumo nocturno muestra *-* mientras no haya medición |
| 38 | Límites del inversor, recarga final hasta la CVL con duración autoaprendida, medición del consumo nocturno, página JK-BMS completa |

## Contenido

- [El panel de un vistazo](#el-panel-de-un-vistazo)
- [Qué necesitas](#qué-necesitas)
- [Consumo de datos](#consumo-de-datos)
- [1. Gestión de energía](#1-gestión-de-energía)
- [2. Estadísticas](#2-estadísticas)
- [3. RESS](#3-ress)
- [4. Cargador VE](#4-cargador-ve)
- [5. JK-BMS](#5-jk-bms)
- [6. Ajustes](#6-ajustes)
- [7. Acceso](#7-acceso)
- [Entre bastidores: así calcula RESS](#entre-bastidores-así-calcula-ress)
- [Seguridad y fail-safes](#seguridad-y-fail-safes)
- [Carpetas, pestañas e importación](#carpetas-pestañas-e-importación)

---

## El panel de un vistazo

El panel está en `https://<cerbo>:1881/dashboard` (las rutas de abajo parten de ahí) y tiene un menú lateral con estas páginas:

| # | Opción de menú | Ruta | Finalidad |
| --- | --- | --- | --- |
| 1 | Gestión de energía | `/ess` | Estado en vivo de batería, inversores y red; controles (DESS, bono solar, modos manuales); planificación (continua); análisis de batería |
| 2 | Estadísticas | `/statistieken` | Energía y red por hora, día o cuarto de hora (Ayer, Hoy, Mañana, Semana, Mes), con totales, la previsión y la potencia de red en vivo; *Historial*: revisar cualquier día con costes por parte |
| 3 | RESS | `/tijdlijn` | Gráfico de los precios por cuarto de hora de dos días con los bloques de carga, descarga y espera previstos |
| 4 | Cargador VE | `/laadpaal` | Estado y control del cargador VE, temporizador, costes por cuarto de hora, propuesta de carga y carga inteligente |
| 5 | JK-BMS | `/jkbms` | Todos los datos del JK BMS: celdas, límites, alarmas e historial |
| 6 | Salud de la batería | `/accugezondheid` | Salud y capacidad de la batería doméstica, sesión de aprendizaje, historial |
| 7 | Ajustes | `/instellingen` | Nueve columnas: potencia y SoC, márgenes de ciclo y tarifas, ubicación y VRM, batería y seguridad, acceso, APIs, datos, actualización, dispositivos externos |

![Menú lateral](docs/readme/0-zijmenu.png)

Abajo en el menú lateral:

- **Idioma**: Nederlands, English, Deutsch, Français o Español (pestaña 5.0). La elección se aplica de inmediato a todas las páginas,
  también a los textos que crean los propios flows (como el modo activo).
- **Línea de build**: `Pre-release 1.0.0 · Build N · Release DD-MM-AAAA` y `RoboSoftNL 2026 ©`. El número de build y la fecha se actualizan
  automáticamente en cada build de los flows mediante `tools/alle-flows.py`. El nombre de versión está en `tools/versie.txt`.

**Teclado** (no en campos de entrada, listas desplegables ni ventanas emergentes):

| Tecla | Acción |
| --- | --- |
| Flecha abajo / arriba | página siguiente / anterior del menú |
| Flecha derecha / izquierda | Gestión de energía: ciclo siguiente / anterior (hoy y mañana juntos); Estadísticas: periodo siguiente / anterior, también en Historial; Ajustes: desplazar columnas |
| 2x flecha izquierda, mantener la segunda pulsación medio segundo | abrir o cerrar el menú lateral |
| 2x flecha derecha, mantener la segunda pulsación medio segundo | bloquear el panel, como el botón del menú lateral (solo con Acceso activado y sesión iniciada) |
| En el *Registro*: izquierda / derecha, arriba / abajo, Esc | elegir otro tipo de líneas, recorrer las líneas, cerrar |
| Menú lateral abierto: arriba / abajo, Intro, Esc | elegir página (borde azul), abrir y cerrar menú, cerrar menú |

**Guía.** El signo de interrogación **?** a la derecha de la barra superior (o la tecla `?`) abre la guía en un panel junto a la página; Esc la cierra.
Hay cuatro pestañas: *Esta página* (haz clic en una parte y se enmarca en la pantalla), *Cómo se hace* (guías por pasos; *Guíame paso a paso*
va de página en página), *Mensajes* y *Teclas*. El buscador busca en todo. En Ajustes cada campo tiene su propio **?** con una explicación,
*Actual*, *Predeterminado* y *Permitido*. En una pantalla estrecha el panel ocupa toda la pantalla y la explicación de una parte señalada
aparece abajo. El rol Usuario no ve nada sobre Ajustes.

![Guía junto a la página](docs/readme/0b-handleiding.png)

Una página larga se desplaza con RePág/AvPág, el ratón o la rueda. Los ciclos de hoy y de mañana se mueven juntos;
un día que no puede avanzar más se queda quieto y solo vuelve a moverse cuando el otro día está en el mismo ciclo.

La página abierta se actualiza sola (por defecto cada 5 o 15 segundos, ajustable en [6.7 Actualización](#67-actualización)). Para que el panel esté tranquilo, una parte solo se vuelve a enviar al
navegador cuando su contenido ha cambiado, y si no una vez por minuto.

---

## Qué necesitas

Sin las cuatro primeras filas el panel no funciona. El resto solo hace falta para la parte indicada.

| Añadido | Necesario para | Dónde |
| --- | --- | --- |
| Victron GX (Cerbo GX) con **Venus OS Large** y Node-RED activado | todo | Remote Console > Venus OS Large. Node-RED 3.0.2 o más reciente |
| Paquete de Node-RED **`@victronenergy/node-red-contrib-victron`** (1.7.29 o más reciente) | medir y controlar inversores, batería y red | incluido en Venus OS Large |
| Paquete de Node-RED **`@flowfuse/node-red-dashboard`** (1.39.0 o más reciente), también llamado Dashboard 2.0 | todas las pantallas | Node-RED > menú > *Manage palette* > *Install*, si aún no está. El antiguo `node-red-dashboard` es otra cosa |
| Conexión a internet | precios de la electricidad de EnergyZero (sin cuenta) | funciona solo |
| ID de sitio y token de VRM | plan de venta a VRM, estadísticas de VRM | Ajustes > 3, ver [6.3](#63-ubicación-y-vrm) |
| **MQTT** activado en el GX | Cargador VE, JK-BMS, Salud de la batería (gráfico de los inversores) y la app | GX: Ajustes > Services > MQTT |
| Clave de Meteoserver (gratis) | previsión solar, sol previsto y sol en la planificación | meteoserver.nl, después Ajustes > 6, ver [6.5](#65-apis) |
| Victron EV Charging Station | Cargador VE y Carga inteligente | conectada al GX |
| JK-BMS por bus CAN o **dbus-serialbattery** (USB/serie) | JK-BMS y Salud de la batería | ver [5. JK-BMS](#5-jk-bms) |
| **Módulo de acceso** (`ress-toegang.js` y `ress-toegang-qrcode.js`) | iniciar sesión con cuentas, PIN y Authenticator | ver [INSTALL.es.md](INSTALL.es.md#6-módulo-de-acceso-inicio-de-sesión-opcional) |
| **Tailscale** en el GX (opcional, no es de Victron) | panel y app fuera de casa, sin abrir puertos en tu router | [TailscaleGX](https://github.com/kwindrem/TailscaleGX), se instala con [SetupHelper](https://github.com/kwindrem/SetupHelper), ver [INSTALL.es.md](INSTALL.es.md#9-fuera-de-casa-con-una-vpn-opcional) |

El paquete `victron-vrm-api` no hace falta: RESS obtiene los datos de VRM por sí mismo.

## Consumo de datos

Medido en la demo de la build 68 con datos de ejemplo, sin compresión; en tu instalación puede ser distinto.

**Internet, siempre (aunque nadie mire): menos de unos 0,5 MB al día.**

| Servicio | Frecuencia | Consumo |
| --- | --- | --- |
| Precios de la electricidad (EnergyZero) | mañana desde las 13:00 cada hora hasta que lleguen; hoy solo si faltan | 47 kB por día de precios, normalmente de 0,05 a 0,15 MB al día |
| Previsión solar (Meteoserver) | cada 2 horas, ajustable de 1 a 6 horas | estimado como mucho 0,25 MB al día |
| Plan de venta a VRM | cada noche y después de un cambio | unos pocos kB al día |
| Estadísticas de VRM | solo con VRM como fuente, o al obtener el historial de VRM | no medido |

Lo que Venus OS envía por su cuenta a VRM no forma parte de RESS y no está incluido.

**Panel abierto: unos 4 a 12 MB por hora y pantalla**, según la página. En casa pasa por tu propia red; fuera, por VPN o VRM, también cuenta
como datos móviles. Abrirlo por primera vez cuesta unos 6 MB más, que el navegador suele guardar después. Por defecto solo la página que tienes
abierta recibe datos nuevos; una pestaña oculta o un teléfono bloqueado no recibe nada. Si desactivas *Actualizar solo la página abierta*, se actualizan todas las
páginas y son unos 26 a 38 MB por hora. El ritmo y el total del día previsto están en [6.7 Actualización](#67-actualización).

| Página | Por defecto cada | Por hora con esa página abierta |
| --- | --- | --- |
| Cargador VE | 5 s | de 4 a 10 MB, hasta unos 15 MB con carga inteligente |
| Gestión de energía | 5 s, análisis de la batería 15 s | de 5 a 9 MB |
| RESS | 15 s | de 6 a 9 MB |
| Salud de la batería | 5 s | de 3 a 7 MB |
| JK-BMS | 5 s | 3 MB |
| Estadísticas y Ajustes | de 5 a 10 s | menos de 1 MB |

**App abierta y conectada al Cerbo: entre 1 y 5 MB por hora** de datos de RESS, según la página; con una app anterior a la build 69 unos 2 MB. Los datos propios de Victron se suman a eso.

---

## 1. Gestión de energía

![Gestión de energía](docs/readme/1-energiebeheer.png)

La página de inicio, en dos columnas. A la izquierda el recuadro **Estado Actual y Batería** con la **Planificación (continua)** debajo
y el botón **Recalcular Precios y Bloques Ahora** abajo; a la derecha **Controles e Interruptores** con el
**Análisis de Batería y Plan de (Des)carga (en vivo)** debajo.

### 1.1 Estado actual y batería

**Batería.** En el centro del recuadro está la misma batería que en la app: 20 barras para el estado de carga (`/Dc/Battery/Soc`
del GX, 5% por barra), rojo hasta 25%, naranja hasta 50%, verde por encima. Al cargar (potencia de batería por encima de 50 W) la barra siguiente
se llena una y otra vez de izquierda a derecha; al descargar (por debajo de −50 W) se vacía la barra superior. A la izquierda están *SoC* (por ejemplo
*62,4%*) y *Capacidad*, el contenido en kWh, por ejemplo *18,0 de 28,9 kWh*:

> contenido (kWh) = SoC / 100 × capacidad de batería medida

Esto solo aparece con una medición de capacidad válida de las últimas 48 horas (ver
[Capacidad efectiva de la batería](#capacidad-efectiva-de-la-batería)) y una capacidad de batería indicada. Si no, solo se muestra el SoC.

**Estado de la batería** (cabecera bajo el indicador) y la animación, como en la app. La dirección sigue lo que hace RESS; solo
cuando RESS está en espera o DESS está activado cuenta la potencia de batería medida `/Dc/Battery/Power`:

| Situación | Estado | Color | Animación |
| --- | --- | --- | --- |
| RESS carga (también manualmente), o la potencia de batería es ≥ 750 W en espera / ≥ 5 W con DESS | Carga | verde | la barra siguiente queda vacía un instante, se llena de izquierda a derecha, se queda llena un momento y se desvanece (1,2 s) |
| RESS descarga (también manualmente), o la potencia de batería es ≤ −750 W en espera / ≤ −5 W con DESS | Descarga | rojo | la barra superior se vacía de derecha a izquierda y se queda vacía un momento (1,2 s) |
| entre medias | Inactivo | naranja | ninguna |
| sin valor | Desconocido | gris | ninguna |

El límite de 750 W en espera hace que la batería solo cuente como cargando o descargando cuando el consumo doméstico o el sol
mueven de verdad mucha energía.

A la derecha está la potencia en W (sin signo), en color en todos los estados: **rojo** cuando la potencia sale de la batería, **verde** cuando entra (sin color por debajo de 5 W).

**Previsión junto a la batería.** A la derecha de la batería, cuando controla RESS, una estimación de cuándo se alcanza el objetivo, con
*Actualizado a las 15:20* debajo:

| Modo | Objetivo | Ejemplo |
| --- | --- | --- |
| Espera | SoC mín. en ese momento | *Con este consumo se alcanza el SoC mín. del 10% hacia 19-12-2026 06:00* |
| Descarga | SoC mínimo de descarga | *A este ritmo de descarga se alcanza el SoC mín. del 35% hacia 18-12-2026 16:20* |
| Carga | SoC objetivo del bloque de carga; en carga manual el SoC máximo al cargar | *A este ritmo de carga se alcanza el 94% hacia 19-12-2026 04:10* |

El flow toma la potencia media de la batería de los últimos 5 minutos:

> tiempo hasta el objetivo = |SoC − SoC objetivo| / 100 × capacidad de batería / potencia media de batería

La capacidad de batería es la capacidad medida de las últimas 48 horas, si no la ajustada. En otro modo la medición
vuelve a empezar: tras 1 minuto hay una primera estimación, luego se renueva cada 5 minutos. En una descarga prevista RESS se detiene
al final de los cuartos de hora de descarga, a veces antes de la hora estimada.

**Sol previsto.** Debajo, separada por una línea, la producción solar prevista según la previsión solar (Ajustes > 6. APIs),
en naranja: *Sol previsto: hoy aún 4,8 kWh · mañana 6,4 kWh*. *Hoy aún* es la suma de las horas que quedan de hoy.

El recuadro queda vacío con DESS, durante la recarga final (el objetivo es entonces una tensión), cuando la batería va en sentido contrario o con
menos de 50 W, cuando el objetivo ya se ha alcanzado o cuando no se ha indicado la capacidad de batería.

**Líneas de la tabla:**

| Línea | Contenido | Fuente |
| --- | --- | --- |
| Batería | tensión (V) · corriente (A) · temperatura (°C) | `/Dc/Battery/Voltage`, `/Current`, `/Temperature` |
| Inversores | estado del sistema y potencia (*carga*, *suministro* o *reposo* con W) | `/SystemState/State`, `/Dc/Vebus/Power` |
| Red | suma de L1 + L2 + L3 en W con *compra* o *vertido* (vertido en verde) | `/Ac/Grid/L1..L3/Power` |
| Modo Activo | una línea propia por dispositivo, también en reposo (desde la build 64): **Batería doméstica** (*Carga*, *Descarga*, *Espera* o *Espera, carga/suministra … W* a partir de 750 W) con el texto del modo debajo; **Cargador VE** (*Cargando … W*, *Cargando … W con sol*, *Previsto 01:30 – 05:57*, *Esperando al coche*, *Ningún coche conectado*) con perfil, SoC de-a, listo hacia y kWh restantes, y de dónde viene la potencia; **Producción solar** (*Suministra … W* a partir de 50 W, *Sin producción*, *Desconocido* con una medición de más de 2 minutos) con el reparto (primero la casa, luego el coche, luego la batería doméstica, el resto a la red; calculado) y la previsión. Color a la izquierda: verde carga, rojo descarga, amarillo suministro, azul previsto, gris reposo. Un dispositivo que no existe no tiene línea. El texto del modo es por ejemplo `LADEN [NACHT] (00:00-04:45) \| 6000W \| MinSoC: 10% \| accu max 6000W, net tot 13750W` o `NALADEN tot 57,00 V (12/60 min, nu 56,80 V)` (traducido en pantalla); con DESS activado, *VRM Dynamic ESS (Automático)*. En espera también muestra cuándo empieza la próxima carga o descarga, por ejemplo *Siguiente: carga a las 02:30 (mañana)*. | pestaña 2.0 |
| Consigna Red y SoC Mín | la consigna y el SoC mínimo que van ahora al GX (al cargar la consigna está en el límite de conexión, ver [Cargar y descargar mediante los límites del inversor](#cargar-y-descargar-mediante-los-límites-del-inversor)); con DESS *Gestionado por VRM DESS* | pestaña 2.0 |
| Horas Solares y Bono Solar | salida – puesta del sol (redondeadas a cuartos de hora) y si el bono solar está activado | pestaña 1.0 |

Los valores en vivo solo se muestran si han llegado en los últimos 2 minutos; si no se muestra "-".
Si el estado del sistema es *Error VE.Bus*, la línea Inversores se pone roja.

El estado del sistema se traduce: Apagado, Baja potencia, Error VE.Bus, Carga bulk, Absorción, Flotación, Almacenamiento, Ecualización,
Paso directo, Invirtiendo, Asistiendo, Mantenimiento batería, Control externo (ESS), Descargando, Mantenimiento, Recargando, Carga programada.

### 1.2 Controles e interruptores

| Control | Qué ocurre |
| --- | --- |
| **Dynamic ESS** (interruptor) | *Activado* = controla VRM Dynamic ESS (DESS Mode 1). *Desactivado* = RESS controla con sus propios bloques de un cuarto de hora (DESS Mode 0). Ver [Cambiar entre DESS y RESS](#cambiar-entre-dess-y-ress). |
| **Bono solar** (interruptor) | Usa la fórmula con bono solar para el precio de venta entre la salida y la puesta del sol. La planificación de venta a VRM y los precios se recalculan de inmediato. |
| **Carga Manual** | Carga con la potencia de carga de ese momento (día o noche), independientemente de la planificación. |
| **Descarga Manual** | Descarga con la potencia de descarga de ese momento, hasta el SoC mínimo de descarga. |
| **Espera Manual** | Mantiene la batería en espera (consigna de espera, MinSoC de espera). |
| **Detener Manual** | Termina el modo manual. La planificación (o DESS) vuelve a tomar el control. |
| **+15 min Alargar / −15 min Acortar** | Mueve el final del modo manual. El paso es ajustable (por defecto 15 min). |

Los botones muestran la duración ajustada, por ejemplo *Carga Manual (60 min)*; tras un cambio en Ajustes en menos de 15 segundos.
El botón del modo activo se pone **verde**, los demás **azules**. Sin modo manual, *Detener Manual* está en verde.
Los colores se actualizan cada 5 segundos.

**Reglas del modo manual** (gestionadas de forma central en la pestaña 1.0):

- La duración es *Modo manual: duración* de Ajustes > 4 (por defecto **60 minutos**), siempre entre la duración mínima y máxima (por defecto 15 y 240 minutos).
- Se puede alargar hasta *ahora + duración máxima*. Acortar a 0 min termina el modo.
- Si DESS estaba activado al empezar, DESS se desactiva temporalmente y se **vuelve a activar automáticamente** cuando el modo expira
  o se detiene. Si cambias entre carga, descarga y espera, se recuerda el estado original de DESS.
- Si activas o desactivas DESS tú mismo, el modo manual termina sin restaurar DESS.
- **La carga manual se detiene definitivamente** en cuanto el SoC alcanza el *SoC máximo al cargar* (si está por debajo del 100%).
- **La descarga manual** se detiene (espera) en el *SoC mínimo de descarga*, y también cuando el SoC es desconocido, antiguo o está congelado.
- Cada 15 segundos el flow comprueba si el modo ha expirado.

### 1.3 Planificación (continua)

Todos los **ciclos** previstos desde ahora hasta el último precio conocido (hoy y, a partir de las 13:00 aprox., mañana), también cuando un ciclo pasa de
medianoche. Un ciclo es una carga seguida de una descarga; un ciclo sin carga descarga energía que ya está en la batería,
un ciclo sin descarga es *solo cargar*. Arriba: hasta cuándo se conocen los precios, el SoC al planificar y la hora del cálculo.

**Bastante para la casa (desde la build 69).** RESS guarda siempre bastante en la batería para la casa hasta la próxima carga y mira para eso 48 horas adelante. Para las horas después del último
precio conocido calcula con el precio medio de la misma hora de los últimos 7 días. Bajo el título aparece entonces *Después, provisional: carga …*. En cuanto llegan los nuevos
precios, RESS vuelve a planificar. Solo se descarga a la red con precios reales.

| Columna | Significado |
| --- | --- |
| # | número del ciclo; el actual o el siguiente tiene una barra blanca, los pasados son grises |
| Carga (azul) | del primer al último cuarto de hora de carga, p. ej. *mar 22-12 23:30 – mié 23-12 05:30*, con el número de cuartos de hora (*con cuartos de espera* si no se carga entre medias) |
| Descarga (verde) | del primer al último cuarto de hora de descarga, con el número de cuartos de hora |
| Valle | precio de compra medio de los cuartos de hora de carga |
| Pico | precio de venta neto medio de los cuartos de hora de descarga |
| Margen | pico − valle (sin carga: pico − el precio de la energía en la batería) |
| SoC | SoC al inicio → tras la carga → tras la descarga |

En una pantalla estrecha (teléfono) se muestra un ciclo cada vez, con las flechas (*Ciclo 1 de 3*) o flecha izquierda/derecha del
teclado para recorrerlos. Ahí los cuartos de hora de carga y descarga aparecen como horas (*mar 23:30-00:00, mié 01:15-02:30, …*):
los pasados en gris, el actual en blanco y negrita.

Bajo la planificación, abajo en el recuadro, está el botón **Recalcular Precios y Bloques Ahora**. Una ventana muestra que RESS está trabajando y después el resultado: cuántos precios hay y cuándo
son la próxima carga y descarga, o por qué ha fallado. Se cierra sola tras 8 segundos.

Cuando hay un modo manual activo, aparece una barra arriba (azul para carga, verde para descarga, naranja para
espera) con la hora de fin y los minutos que quedan. Los cuartos de hora de hoy que caen en esa ventana llevan
**(ajustado)** tras la hora.

Sin ciclos rentables aparece *Ningún ciclo rentable; la batería está en espera*.

### 1.4 Análisis de batería y plan de (des)carga (en vivo)

Un panel de control que se actualiza cada 15 segundos.

| Línea | Contenido | Color |
| --- | --- | --- |
| Lectura SoC | *OK: 62,4%*; *Antiguo* si no ha llegado ningún valor en 60 s; *Congelado en x%: descarga en pausa*; *Desconocido* | verde o rojo |
| Capacidad de batería | capacidad medida, capacidad ajustada, última medición (al cargar o descargar) y hace cuánto | naranja si la capacidad medida es inferior al 90% de la ajustada |
| Último bloque de carga | SoC al final del último bloque de carga frente al SoC calculado, con la desviación | naranja con un 3% o más por debajo |
| Obtener precios | por día *OK* con hora y número de cuartos de hora (por ejemplo 96/96), *OK (precios por hora, próximo intento hh:mm)*, *aún no publicado*, *se obtiene a partir de las 13:00*, o *ERROR* con el intento x/9 y la hora del próximo intento, o *DETENIDO* | rojo en caso de error |
| Tras la descarga | el límite inferior del siguiente ciclo con descarga, por ejemplo *23% (3,9 kWh de consumo doméstico hasta las 01:15, luego carga)* (desde la build 63) | |

**Plan de (des)carga (en vivo)** (desde la build 64; hasta la build 63 solo el plan de descarga). La cabecera muestra por ciclo cuándo se calculó,
con qué SoC, la descarga y dónde se detiene, y cuánta energía hay disponible y prevista (con déficit o excedente). Debajo los
**5 próximos cuartos de hora** con carga o descarga, desde el cuarto de hora actual: **Cuarto**, **Modo** (carga azul, descarga naranja, espera gris), **Precio**,
**Potencia** y **SoC** (SoC previsto al inicio del cuarto de hora). La descarga usa el reparto en vivo (ver [Control de descarga en vivo](#control-de-descarga-en-vivo)),
la carga y el resto la planificación continua. Cada cuarto de espera entre medias tiene su propia línea.
*Mostrar todos los cuartos (n)* despliega toda la lista, *Mostrar menos* la vuelve a plegar. Sin carga ni descarga prevista:
*Ningún plan de descarga activo* con guiones.

**Últimas notificaciones.** Las cinco notificaciones más recientes de todos los flows; **Más ›** abre una ventana con las últimas 25
(las más recientes primero), como en la app (errores en rojo, avisos en naranja), por ejemplo una
obtención de precios fallida, un bloque de carga que no llegó a lleno o una actualización de VRM fallida. La misma notificación no se repite
en 10 minutos; se guardan como máximo 50 notificaciones.

---

## 2. Estadísticas

![Estadísticas](docs/readme/2-statistieken.png)

Las mismas estadísticas que en la app. **Fuente** (elección en [7. Datos](#66-datos)): por defecto las **mediciones propias
del Cerbo**; con la fuente VRM (o para un periodo sin mediciones propias) la **API de VRM** con el ID de sitio VRM y el token de
Ajustes > 3 (ver [Ubicación y VRM](#63-ubicación-y-vrm)). Abajo se indica la fuente usada.
Los botones del periodo y la fecha de *Historial* se quedan arriba al desplazarte hacia abajo (desde la build 77).

**Mediciones propias.** Cada 5 segundos el flow (pestaña 3.0, grupo 3.1) lee la potencia de red (L1+L2+L3), la potencia solar,
la potencia de batería (`/Dc/Battery/Power`), el cargador VE y el SoC. El consumo es red + sol − batería. La energía se
suma por cuarto de hora y se reparte como VRM: el sol primero al consumo, luego a la batería, el resto a la red; la descarga de batería
primero al consumo, el resto a la red; la compra de red primero al consumo, el resto a la batería. Cada cuarto de hora
completado va al archivo mensual `/data/home/nodered/.node-red/ress-statistieken/AAAA-MM.json` (unos 50 bytes por cuarto de hora,
unos 140 kB al mes). Tras un reinicio los archivos se vuelven a leer; solo faltan los minutos en que Node-RED no estaba en marcha.

**Periodo.** Arriba eliges *Ayer*, *Hoy*, *Mañana*, *Semana* (los últimos 7 días), *Mes* (los últimos 30 días) o *Historial*, también con flecha izquierda/derecha. *Mañana* está en gris hasta que se conocen los precios de mañana; al hacer clic se ve cuándo llegan. A medianoche la página pasa sola al nuevo día; en *Historial* se mantiene la fecha elegida.

![Historial](docs/readme/2b-history.png)

**Historial** (desde la build 64): revisar un día a partir de las mediciones propias. ‹ › retrocede o avanza un día; la fecha abre un
calendario con el importe por día (verde recibido, − pagado, gris sin datos). Arriba cuatro totales: *Pagado a la red*, *Recibido de la red*,
*Coste del día* y *Beneficio del sol y la batería* (frente a todo de la red). Debajo partes desplegables (*Desplegar todo / Plegar todo*; desde la build 74 todo plegado al abrir),
cada una con una barra gris oscuro con las cifras principales: **Batería doméstica** (cargado y descargado, coste e ingreso, desgaste, resultado, gráficos carga/descarga
y SoC, sesiones), **Coche** (de la red, el sol y la batería doméstica, sesiones de carga con coche y batería de-a de la carga inteligente), **Consumo doméstico** (por hora, noche, cuarto de hora
más alto, 7 días anteriores), **Sol** (adónde fue, previsto y conseguido), **Red** (por hora), **Precios de la electricidad** (por cuarto de hora, con lo que hizo la batería)
y **Datos de batería y notificaciones** (tensión de celda más baja y más alta, temperatura, tiempo cargando/descargando/en espera, notificaciones de ese día).

**Potencia durante la carga** (desde la build 75). Abre una sesión de carga en *Coche* para ver la potencia medida cada 10 segundos, con la corriente ajustada en línea discontinua y la carga adicional tras el 100 % en su propio color.
Señala o toca el gráfico para ver los valores. RESS mide cada 10 segundos y lo guarda primero en memoria; cada 15 minutos se escribe de una vez en `ress-statistieken/laden_AAAA-MM.jsonl`, así que se escribe poco.
Si se va la luz, pierdes como máximo esos 15 minutos. Los archivos se conservan el mismo tiempo que las demás mediciones (Ajustes > 7). Las sesiones anteriores a la build 75 muestran medias por cuarto de hora.
La casa y el coche se reparten red, sol y batería en proporción; el sol es gratis, la energía de la batería cuesta lo que costó cargarla. Los precios por cuarto de hora, la tensión de celda,
la temperatura y las notificaciones se guardan desde la build 64 (archivo anual `ress-statistieken/dagen_AAAA.json`); los días más antiguos solo muestran kWh.

**Previsión** (Hoy y Mañana). Las barras rayadas son una previsión, las barras sólidas están medidas. Con *Hoy* la hora
actual (parte medida más la previsión para el resto de la hora) y las horas siguientes están rayadas; con *Mañana* todo el día,
y entonces los totales y la red (por hora, punteada) también son previsiones. El SoC previsto es una línea azul punteada que empieza en
el SoC actual. El flow calcula por cuarto de hora desde ahora hasta el final de mañana:

| Parte | Previsión |
| --- | --- |
| Sol | según la previsión solar (Ajustes > 6. APIs) |
| Consumo | media del mismo cuarto de hora de los últimos 7 días (mediciones propias, sin cargador VE) |
| Carga de batería | en un bloque de carga previsto: consigna de carga + sol − consumo, hasta el SoC objetivo del bloque |
| Descarga de batería | en un cuarto de hora de descarga previsto: lo que está por encima del *SoC mínimo de descarga*, repartido entre los cuartos de descarga restantes |
| Espera | sol − consumo (+ consigna de espera) entrando o saliendo de la batería, entre el *SoC mínimo en espera* y el 100% |
| Cargador VE (desde la build 74) | una planificación iniciada (Inicio/parada, Parada o carga inteligente): lo que el coche aún va a cargar, con el coste previsto en el recuadro *Cargador VE*. Con Parada sin *Coche y objetivo* RESS calcula hasta la hora de parada; si el coche se llena antes, será menos |

La capacidad es la capacidad medida (si es reciente) o la ajustada. Si aún no se conoce la planificación de mañana (los precios
suelen llegar después de las 13:00), Mañana solo calcula con espera; se indica abajo en la página. Si los precios ya están pero la diferencia de precio es demasiado pequeña para un ciclo, también se indica.

**Totales** del periodo elegido, en dos grupos: *Consumo de red* (rojo) e *Inyección* (verde), y al lado *Consumo*,
*Batería cargada*, *Batería descargada*, *Cargador VE* y *Solar*.

**Importes** (desde la build 73, con las mediciones propias del Cerbo). Debajo de los kWh, cada ficha muestra lo que costó o aportó y, debajo, el precio medio ponderado por kWh. Hay dos grupos:

| Grupo | Ficha | Qué significa el importe |
| --- | --- | --- |
| **Pagado y recibido de verdad** | Consumo de red | lo que pagaste a la red: cada cuarto de hora al precio de compra de ese cuarto de hora |
| | Inyección | lo que recibiste de la red, al precio de venta. Arriba a la derecha está el saldo de ambos |
| **Reparto en tu instalación** | Consumo | lo que costó la casa: electricidad de la red al precio de compra, de la batería al precio medio de carga, sol gratis |
| | Batería cargada | lo que costó cargar de la red; el sol es gratis |
| | Batería descargada | el valor: vendido a la red o compra ahorrada. Sin descontar los costes de carga ni el desgaste |
| | Cargador VE | lo que costó el coche, calculado igual que la casa |
| | Solar | el valor: compra ahorrada más venta. El sol que fue a la batería solo cuenta al descargarla |

El segundo grupo es un cálculo y se solapa con el primero: no sumes esos importes a la red. Las reglas son las mismas que en *Historial*. Los costes fijos no cuentan.
Si no hay precios guardados de un día, la página indica cuántos días abarca el importe. RESS obtiene una sola vez los precios de los días anteriores a la build 64 y los convierte con tus fórmulas actuales. Con la fuente VRM solo ves kWh. En *Mañana* los importes son una previsión.

**Energía por hora** (Ayer, Hoy) o **por día** (Semana, Mes): por periodo barras una junto a otra en el orden de la leyenda:
consumo (morado), carga de batería (rojo), descarga de batería (verde), cargador VE (amarillo) y sol (naranja), con el estado de carga de la batería como línea
azul en el eje derecho (0–100%). Con Semana y Mes la energía es el total diario y el SoC la media diaria. Con Hoy
la hora actual está marcada como *Ahora*.

Desde la build 78 la leyenda muestra también el total de cada tipo, igual que las tarjetas. En la batería aparece el nivel de ese momento (Hoy), el nivel al final del día (Ayer y Mañana) o la media (Semana y Mes). En *Mañana* todo está rayado, porque es una previsión; un guion significa que RESS aún no lo sabe.

**Red por cuarto de hora** (Ayer, Hoy) o **por día** (Semana, Mes): la energía neta de red como línea, roja por encima de 0
(compra) y verde por debajo de 0 (vertido); el color cambia justo en la línea cero. Junto a la leyenda están la compra
y el vertido totales. Con Hoy, junto a *Ahora*, la **potencia de red en vivo** del GX (L1+L2+L3), actualizada cada 5 segundos:
roja al comprar, verde al verter.

| Magnitud | Cálculo (códigos VRM: P = sol, G = red, B = batería; c = a consumidores, b = a batería, g = a red) |
| --- | --- |
| Consumo | Gc + Pc + Bc, menos el cargador VE (para no contar dos veces una sesión de carga) |
| Sol | Pc + Pb + Pg |
| Carga / descarga de batería | Gb + Pb / Bc + Bg |
| Compra / vertido de red | Gc + Gb / Pg + Bg |
| Cargador VE | `evE` de `live_feed_kwh` |
| Batería (SoC) | `bs` (media por periodo) |

Los datos solo se obtienen mientras la página está abierta: al abrirla, al elegir un periodo y luego cada 5
minutos. Una respuesta de menos de 4 minutos sale de la memoria. VRM procesa las mediciones con algo de retraso, así que
puede faltar la última hora. Si la obtención falla, se mantienen los últimos datos conocidos con un aviso.
VRM omite los cuartos de hora en que no se envió ni recibió nada de la red; en *Red por cuarto de hora* cuentan como 0.

---

**A la app.** La pestaña 6.0 envía cada minuto las mediciones propias de 3.0 a la app (retained), así la app no necesita las estadísticas de VRM en casa ni por VPN:

| Topic | Dirección | Contenido |
| --- | --- | --- |
| `robosoft/ress/statistieken/kwartieren` | a la app (retained) | ayer y hoy por cuarto de hora, incluido el cuarto de hora en curso; Wh repartidos como en VRM |
| `robosoft/ress/statistieken/dagen` | a la app (retained) | los últimos 30 días hasta ayer, por día, con cada nuevo cuarto de hora |
| `robosoft/ress/statistieken/kosten` | a la app (retained) | los importes de Ayer, Hoy, Mañana, Semana y Mes, como en la página (desde la build 73) |

## 3. RESS

![RESS](docs/readme/3-ress.png)

Un gran gráfico de **dos días**: hoy y mañana. Tras la medianoche el día anterior sigue a la izquierda hasta que llegan los
precios del nuevo día; entonces el gráfico avanza un día.

**Arriba:**

- Leyenda: Carga (azul), Descarga (verde), Espera (naranja), Compra (línea azul continua),
  Venta (línea verde punteada), SoC (línea continua, el SoC medido en el tiempo transcurrido, desde la build 64),
  SoC previsto (línea punteada desde ahora) y Ahora (línea roja con la hora actual). Un cuarto de hora de carga es medio amarillo si la batería también carga con sol (medido o previsto, desde la build 67). Sobre el gráfico corchetes por ciclo (*Ciclo 1*, *Ciclo 2*, …).
- A la derecha: *Planificación hecha HH:MM · comprobada HH:MM*. "Hecha" es el último momento en que el reparto de bloques cambió de verdad,
  "comprobada" el último momento en que se recalculó. Si no fue hoy, se añade la fecha.
- Por día: fecha, **Valle** (precio de compra más bajo), **Pico** (precio de venta más alto) y el número de ciclos.

**El gráfico:**

- Dos líneas de precio por cuarto de hora: el **precio de compra** (lo que pagas) y el **precio de venta** (lo que recuperas), ambos todo incluido
  según las fórmulas de tarifa de Ajustes > 2. La línea de venta sube en las horas de sol cuando el bono solar está activado.
- Etiquetas en el precio de compra más bajo y en el precio de venta más alto de cada día (en negrita), y cada 3 horas el precio de compra. Las etiquetas nunca se solapan.
- Línea morada = medianoche, línea roja = ahora. Una línea roja punteada marca 0,00 € cuando hay precios negativos.
- Arriba a la izquierda: **Diferencia valle-pico mínima necesaria**, la diferencia entre precio de venta y de compra necesaria para un ciclo:

  > diferencia mínima = (valle + diferencia mínima de ciclo + coste de desgaste de batería) / rendimiento − valle

- **Valle-pico por ciclo:** para cada ciclo (sesión de carga y descarga) de ambos días dos líneas grises punteadas, desde el
  cuarto de hora de compra más barato del bloque de carga hasta el cuarto de hora de venta más caro del bloque de descarga: la inferior a la altura
  del valle, la superior a la altura del pico. Bajo la línea superior está la diferencia (pico − valle), en **verde** si
  es al menos la diferencia mínima necesaria, si no en **rojo**. Ojo: la planificación es más estricta y usa el cuarto de hora
  más caro del bloque de carga (ver [Planificación](#planificación-continua-desde-la-build-61)).
- El eje y se ajusta automáticamente a los precios de ambos días.

**La barra de bloques** bajo el gráfico muestra por cuarto de hora lo que hace la planificación: azul = carga, verde = descarga,
Desde la build 75, una franja **rosa** en la parte baja de la barra muestra cuándo carga el coche: previsto (rayado) y ya cargado (lleno).
naranja = espera, gris oscuro = aún sin precio. Un modo manual activo sustituye los cuartos de hora de la barra
desde ahora hasta el final de ese modo.

**Detalle del cuarto de hora.** Pasa el ratón por encima de un cuarto de hora (o tócalo) para ver los detalles:

```
16-12 18:15-18:30 | Descarga (82%) | Compra: 0,3120 € | Venta: 0,3260 €
```

Al cargar se muestra el objetivo de SoC (el SoC máximo), al descargar el SoC previsto tras ese cuarto de hora, en espera el MinSoC de espera.

**Precios por hora.** Si los precios por cuarto de hora de un día aún no se han publicado, aparece un aviso rojo bajo *Detalle del cuarto de hora*,
por ejemplo *19-12-2026: aún precios por hora, los precios por cuarto de hora aún no se han publicado. Último intento 18-12-2026
17:04, siguiente 17:19.* (ver [Obtener precios](#obtener-precios)). La línea del gráfico es entonces una escalera por hora.

**Recalcular Precios y Bloques Ahora.** Vuelve a obtener de inmediato los precios de hoy y de mañana y recalcula los bloques
(el mismo botón que en la página de inicio).

Los días de cambio de horario de verano e invierno se tratan correctamente: el gráfico sigue el número real de cuartos de hora (92, 96 o 100).
Si los precios de mañana aún faltan después de las 13:00, el motivo y el próximo intento aparecen debajo del gráfico (o en la mitad vacía).

---

### Secuencia: previsto y real (desde la build 80)

![Secuencia](docs/readme/3b-verloop.png)

El botón **Secuencia** está debajo de la barra de colores. Con las flechas vas un día atrás.

- **Arriba** están la carga, la descarga, el solar y el consumo: lo real y lo previsto. La marca blanca es lo previsto. Debajo, la diferencia en porcentaje, también de 7 días.
- **La lista** muestra lo previsto y lo real por cuarto de hora. Los que fueron bien comparten una línea; haz clic para verlos. Con los botones de arriba eliges Carga, Descarga, Espera o Solo desviaciones.
- **Rojo**: menos de la mitad de la energía prevista, sin motivo conocido. **Naranja**: más de un 20 % distinto de lo previsto. Las diferencias pequeñas, hasta 0,3 kWh, no cuentan.
- **Motivos conocidos**, por ejemplo: objetivo de carga alcanzado, energía reservada para la casa, modo manual, sesión de aprendizaje, Dynamic ESS activado o una batería que permite menos. No dan aviso.
- **Paneles solares**: el rendimiento medido de los últimos 14 días útiles y del mismo periodo un año antes. Esta cifra es independiente del ajuste automático, así que también se nota un descenso lento. Hacen falta al menos 5 días útiles.
- La planificación se guarda desde la build 80. De días anteriores solo ves la medición.

**Aviso.** En el minuto siguiente a cada cuarto de hora, RESS comprueba si la energía entró o salió de verdad de la batería. Aparece una ventana en todas las páginas con:

- 2 cuartos de hora rojos seguidos (uno de espera en medio no cuenta);
- 3 cuartos de hora rojos en 3 horas;
- más de una cuarta parte y al menos 1 kWh de menos en 3 horas.

![Aviso](docs/readme/3c-waarschuwing.png)

*Visto* cierra la ventana en este navegador. Si después falla otro cuarto de hora, vuelve a aparecer. Mientras no se resuelva, el botón **Secuencia** muestra un signo de exclamación rojo.

**Desajuste.** Si el solar, el consumo, la carga o la descarga se desvía en el mismo sentido 5 de los últimos 7 días (más de un 20 % y 2 kWh), se indica en la secuencia y una vez en *Últimas notificaciones*. RESS no ajusta nada por sí mismo.

## 4. Cargador VE

![Cargador VE](docs/readme/4-laadpaal.png)

Control de la Victron EV Charging Station por MQTT en el Cerbo, con un temporizador que funciona en el propio Cerbo.
El panel y la app RESS usan **el mismo temporizador** (topic `robosoft/evtimer/*`), así el teléfono no tiene que estar encendido.
Desde la build 73 ese temporizador forma parte de RESS (pestaña 7.0, grupo *Laadtimer*). Si la antigua pestaña *Victron custom laadplanner* sigue ahí, elimínala y haz clic en **Deploy**; hasta entonces RESS no controla el cargador por duplicado.

### 4.1 Estado

Modo del cargador VE (Manual, Auto o Programado) y seis valores:

| Valor | Fuente |
| --- | --- |
| Estado | Desconectado, Conectado, **Cargando** (verde), Cargado, Esperando al sol, Esperando al inicio, SoC bajo, o un error (fallo a tierra, corriente residual, sobrecalentamiento, …) |
| Potencia | `Ac/Power` (W) |
| Corriente | corriente de carga ajustada `SetCurrent` (A) |
| Sesión | energía cargada en esta sesión (kWh) |
| Tiempo de carga | duración de la sesión (h:mm) |
| Temporizador | *inicio en 4:26 h*, *parada en 1:15 h* o *esperando al coche* (naranja) |

### 4.2 Controles

- **Iniciar / Detener.** Sin horario: *Iniciar carga* y *Detener carga* (detener pide confirmación). Con horario:
  *Iniciar temporizador* activa el horario; *Detener temporizador* lo desactiva (el horario se mantiene hasta que sales de la página). Cuando el coche carga según
  el horario, el botón derecho pasa a ser *Detener carga*. Iniciar/detener solo funciona en el modo Manual del cargador.
- **Corriente de carga.** De 6 A hasta la corriente máxima del cargador, en pasos de 1 A. El nuevo valor va al cargador tras una pausa de 0,7 s.
- **Modo del temporizador:**

  | Modo | Significado |
  | --- | --- |
  | Apagado | sin horario |
  | Inicio/parada | cargar de la hora de inicio a la hora de parada |
  | Parada | cargar ahora, parar a la hora de parada |
  | Carga inteligente | Node-RED planifica y controla el coche junto a la batería doméstica (desde la build 64, ver 4.4) |
  | 🗑 | borrar el horario (con confirmación), también en el Cerbo |

  El modo no se puede cambiar mientras el temporizador está activado o en marcha.
- **Guardar con Iniciar temporizador** (desde la build 71). Lo que eliges en *Modo temporizador*, las horas y *Carga inteligente* es al principio solo una propuesta en pantalla: RESS calcula los costes y el SoC previsto, pero no guarda nada.
  Solo *Iniciar temporizador* lo guarda todo. Si antes cambias de página o la actualizas, todo vuelve a los valores predeterminados: *Apagado*, 10 A, cargar hasta el 100 %, listo a las 07:00 y nivel inicial vacío. Los perfiles de coche se conservan.
  Si haces clic en *Iniciar temporizador* justo después de un cambio, RESS calcula primero y luego empieza con los valores nuevos (desde la build 72). Si no cabe, primero eliges qué debe pasar.
  Con el temporizador en marcha, los cambios van al Cerbo de inmediato.
- **Cerbo ✓ / Guardado HH:MM.** Verde cuando el temporizador en el Cerbo ha respondido en los últimos 90 segundos y ha confirmado el último
  cambio. Rojo *Inalcanzable* cuando el temporizador no responde. Sin confirmación en 30 s aparece un aviso.
- **⚡ Propuesta de carga.** Elige una duración de carga (por cuarto de hora, hasta 12 horas) y recibe dos propuestas a partir de los precios por cuarto de hora de RESS
  de las próximas 24 horas:
  - *Más barato* (o *Más barato de noche* cuando el inicio está entre las 21:00 y las 07:00): la ventana contigua con el precio de compra medio más bajo;
  - *Lo antes posible*: el primer cuarto de hora completo desde ahora.

  Si las dos están a menos de media hora entre sí, solo queda una. *Guardar* convierte la propuesta en el horario (modo Inicio/parada).

### 4.3 Temporizador y costes

- **Inicio y Parada** con −/+ en pasos de un cuarto de hora. Una hora de inicio en el pasado pasa al siguiente cuarto de hora.
  Si el inicio se consigue más tarde (coche aún no conectado, o el cargador no responde), **la hora de parada se desplaza también**, para que
  la duración de carga siga igual. Acortar a antes de ahora durante una sesión en curso pide confirmación primero.
- **Resumen:** duración de carga · aprox. kWh / costes, y el precio medio, más bajo y más alto.
- **Gráfico de barras** por cuarto de hora: altura = precio; color **verde** (tercio más barato), **naranja** (tercio medio) o
  **rojo** (tercio más caro) del rango de precios dentro de la sesión. Durante la carga, los cuartos de hora pasados son naranjas,
  el resto gris, con una línea roja de ahora.
- **Por cuarto de hora:** tabla con la hora, el precio por kWh y los costes por cuarto de hora, con el total.
- **Consejo:** si empezar una hora más tarde cuesta al menos 0,05 € menos, se indica con el importe.

**Cálculos:**

> potencia (kW) = corriente de carga (A) × 230 V × 3 fases / 1000
>
> energía por cuarto de hora (kWh) = potencia / 4  (a 16 A: 11 kW, 2,76 kWh por cuarto de hora)
>
> costes por cuarto de hora = energía en ese cuarto de hora (parcial) × precio de compra de ese cuarto de hora

El precio es el **precio de compra por cuarto de hora** de la tabla de precios de RESS (todo incluido, ver Ajustes > 2). Durante la carga:

> hasta ahora = energía de sesión medida × precio medio ponderado en el tiempo de los cuartos de hora pasados
>
> pendiente = energía estimada de los cuartos de hora (parciales) restantes × su precio

**Avisos:** coche no conectado (el temporizador arranca en cuanto llega el coche, comprobado cada 5 minutos); fallo al iniciar o detener
(reintento cada 5 minutos); inicio conseguido más tarde (hora de parada desplazada); el inicio no se consiguió antes de la
hora de parada; el Cerbo no confirmó el último cambio.

**No descargar la batería en el coche.** Cuando el coche carga (más de 500 W) mientras RESS está en espera, el control mantiene quieta la
batería doméstica, para que la potencia del coche venga de la red y no de la batería doméstica; ver *Batería doméstica durante la carga* en 4.4.

### 4.4 Carga inteligente

Cuarto modo de temporizador **Carga inteligente** (desde la build 64): Node-RED planifica el coche junto a la batería doméstica y controla él mismo el cargador; el temporizador queda desactivado.

Lo que muestra la página depende del modo del temporizador, igual que en la app (desde la build 73):

| Modo temporizador | Lo que ves |
| --- | --- |
| Apagado y Parada | ningún bloque para el coche |
| Inicio/parada, aún sin iniciar | *Coche y objetivo*: coche, batería al inicio y cargar hasta. La hora de parada y la propuesta de carga salen de ahí. Solo si ya has introducido un coche |
| Carga inteligente, aún sin iniciar | *Carga inteligente* con todos los campos de abajo y después la planificación |
| Carga inteligente, sesión en curso | una línea con el coche, el objetivo y la hora de fin. Son fijos; haz clic primero en *Detener temporizador* para cambiarlos. La opción *Si la batería doméstica también carga* sigue disponible |

![Carga inteligente](docs/readme/4b-slim-laden.png)

Los campos:

| Campo | Función |
| --- | --- |
| Coche | elegir un perfil de coche; *Nombre y datos* (nombre, capacidad útil en kWh, pérdida prevista en %) y *Coche nuevo*. La pérdida se aprende tras cada sesión (pregunta *¿Se alcanzó ese objetivo?*) |
| Batería al inicio | el SoC del coche al enchufarlo; rellenar de nuevo en cada inicio. Con un dongle OBD2 lo rellena RESS (ver abajo) |
| Cargar hasta | SoC objetivo, al menos inicio + 25%; a partir del 75% al inicio fijo al 100% |
| Listo a las | hora de fin; la planificación apunta a media hora antes |
| Si la batería doméstica también carga | **10 A** junto a la batería doméstica (la batería doméstica conserva sus cuartos de hora más baratos, el coche carga a la vez a 10 A, antes y después a 16 A) o **16 A, prioridad coche** (16 A en todas partes; la batería doméstica recibe lo que queda en la conexión) |

**Nivel de batería desde el coche (opcional, desde la build 78).** Con un dongle OBD2 en el coche y un ESP32 junto a la entrada como lector, RESS sabe lo cargado que está el coche.

- Crea una *Clave del lector* en *Ajustes* > 9 y ponla en el ESP32. Vincula después el dongle en *Nombre y datos* del coche y elige el tipo de coche.
- Cuando el coche llega a casa, RESS rellena *Batería al inicio* e indica a qué hora se midió. Siempre puedes cambiarlo tú. Una medición vale 12 horas; eso se ajusta en *Ajustes* > 9.
- Durante la carga, RESS sigue el nivel medido y se detiene en el objetivo medido. También ajusta con ello la pérdida de carga. Ambas cosas se pueden desactivar por coche.
- Haz clic en la línea del nivel de batería para ver todos los datos del coche, como la salud de la batería, la tensión de las celdas, el kilometraje y los códigos de error. Solo un Administrador ve el número de bastidor (VIN); nunca aparece en el registro, en una copia de seguridad ni en la app.
- Una medición nunca inicia la carga por sí sola. Sin dongle ni lector, la Carga inteligente funciona como siempre.

**Planificación.** Cuartos de hora hasta *Listo a las* (al menos 24 horas por delante; si faltan los precios de mañana, provisionalmente con los de hoy). Por cuarto de hora la corriente
que cabe en el límite de conexión junto a la batería doméstica y la casa; el sol cuenta como gratis (70% del sol previsto, a partir de 6 A). Desde la build 76 la carga empieza en el
mejor momento y sigue sin interrupción hasta el objetivo. En los cuartos de hora más caros el coche carga a 6 A, la corriente más baja. La carga solo se interrumpe si no quedan 6 A en la conexión. El planificador de la batería doméstica (2.0) deja libres en la conexión los cuartos de hora previstos para el coche.

**Resumen**: necesario para el coche (con pérdida), cuartos de hora de carga, coche listo o coche alcanza, sol al coche, batería doméstica de-a, costes. Debajo el gráfico
hasta *Listo a las* (altura = precio de compra) y los periodos de carga. **Propuesta de usar la batería doméstica**: si cargar el coche desde la batería doméstica en cuartos de hora caros ahorra al menos
0,25 € y queda suficiente para la casa, con *Usar* / *Ahora no*. **Poco tiempo**: *Iniciar carga* abre una ventana con *16 A, prioridad coche*,
*Hora de fin más tarde* (una elección solo ajusta la entrada) e *Iniciar de todos modos, hasta x%*.

**Ejecución** (cada 5 s): Mode 0 (manual), corriente de carga e inicio/parada por cuarto de hora, con como máximo una escritura cada 30 s; se miden los kWh cargados.
La sesión se detiene cuando el coche ha terminado o 30 minutos después de *Listo a las*. Si la conexión se queda corta, la corriente de carga baja temporalmente, como mínimo hasta 6 A.

**¿Cuándo ha terminado el coche?** (desde la build 75, en cada modo)

- El coche casi no pide corriente durante 5 minutos, después de haber cargado de verdad. El estado *Cargado* del cargador no basta: a veces aparecía antes de empezar a cargar.
- O ya están los kWh calculados. Si *Cargar hasta* es 100 %, el coche sigue cargando a 6 A (desde la build 76) para equilibrar sus celdas, hasta que para solo o hasta que termina *Seguir cargando coche tras 100%* (Ajustes > 4, 60 minutos por defecto).
- Cuando termina la carga, el *Modo temporizador* vuelve solo a *Apagado* (desde la build 76). Si haces clic tú mismo en *Detener temporizador*, tu elección se mantiene hasta que abras otra página.
- Si con *Inicio/parada* o *Parada* no has rellenado *Batería al inicio*, la carga se detiene a la hora de parada.
- Si el coche no empieza, RESS lo intenta tres veces más. Si no lo consigue, un aviso te pide desbloquear y bloquear el coche, o volver a enchufarlo.

**Corriente de carga temporalmente más baja.** Si tu casa supera el límite de conexión, el coche da un paso atrás: tras 60 segundos si el exceso es pequeño, tras 10 segundos si pasa de 1500 W. Cuando hay margen durante 5 minutos, se añade 1 A cada minuto.
La página indica por qué la corriente es más baja y a qué hora vuelve a subir como muy tarde.

Las sesiones terminadas pasan al Historial. Perfiles, elecciones y una sesión en curso se guardan en el archivo de ajustes y sobreviven a un reinicio.

**Batería doméstica durante la carga** (2.0, solo RESS): cuando el coche carga (más de 500 W) y la batería doméstica está en espera, la consigna de red pasa al
límite de conexión y la corriente de carga máx. DVCC a 0 A, para que la batería no se descargue en el coche ni cargue de la red. Si el sol vierte más de 250 W
durante 1 minuto, espera normal (el sol va a la batería); se vuelve cuando la batería descarga 250 W o más durante 1 minuto (al menos 5 minutos entre cambios). Si la
batería doméstica se usa para el coche, espera con el inversor limitado a la potencia prevista para el coche. Al descargar, el inversor se limita a la potencia de descarga
prevista; sin un techo de inversor conocido, la consigna sube con la potencia del cargador. Sin un techo DVCC conocido se mantiene la regla antigua:
subir la consigna con la potencia del cargador.

---

## 5. JK-BMS

![JK-BMS](docs/readme/5-jk-bms.png)

Todos los datos del JK BMS, al estilo de la app de JK (tarjetas negras, valores verdes). Los datos vienen del
servicio de batería del Cerbo (`N/<portal>/battery/<instance>/…`). La página elige la batería con "JK" en el nombre, si no la
batería con tensiones de celda individuales, si no la primera. **Solo se muestra lo que informa el BMS**; los valores que faltan
se omiten (también líneas enteras). Una batería que no ha enviado nada en 10 minutos deja de contar.

Lo que ves depende de la conexión:

- **Bus CAN** (BMS-Can, como en la captura): el BMS transmite el resumen que Victron conoce por CAN: tensión,
  corriente, SoC, SoH, capacidad, CCL/CVL/DCL, celda más alta y más baja (como *módulo::celda*, por ejemplo `00::08`), temperaturas,
  alarmas y módulos. **No incluye tensiones de celda individuales, temperatura MOS, ciclos de carga ni información de balanceo.**
- **USB/serie** (dbus-serialbattery): además todas las tensiones de celda, balanceo por celda, temperatura MOS, ciclos de carga
  y más historial.

Con bus CAN la página es compacta: las tarjetas que quedan vacías por CAN (Tiempo real, Tensiones de celda) no se muestran.

| Tarjeta | Contenido |
| --- | --- |
| Resumen | anillo de SoC con los Ah restantes *de* los Ah nominales; tensión, corriente, potencia, estado (modo de carga como Bulk/Absorption/Float, si no *Carga*, *Descarga* o *Reposo* según la corriente, ±0,5 A), tiempo restante (∞ al cargar), capacidad restante y diferencia de tensión; por serie también el número de celdas y las píldoras *Carga*, *Descarga*, *Balanceo* ON/OFF |
| Celdas y límites | celda más alta y más baja con pack y celda (por ejemplo *pack 1, celda 9*; la más baja en rojo), diferencia de tensión, temperatura más alta/baja, límite de carga (CCL/CVL), límite de descarga (DCL), salud (SoH) y alarmas activas (*ninguna* si todo está OK) |
| Tiempo real | solo por serie: Bat. Power, Capacity, Remain. Cap., Volt.-Diff, MOS Temp., Battery T1–T4, Cell AVG, Cycle Count, Total Ah Drawn, Heater, Volt. y Current |
| Tensiones de celda | solo por serie: todas las tensiones de celda (hasta 32). Rojo = celda más baja, gris = celda más alta, ⇄ = celda en balanceo |
| Control de carga | tensión de carga (CVL), *batería llena a* (la CVL durante el último bulk/absorción), corriente de carga (CCL), corriente de descarga (DCL), subtensión; por serie también el modo de carga, lo que limita la carga/descarga y la última carga completa |
| Dispositivo y estado | producto, ID de producto, número de serie, firmware, (hardware), conexión, capacidad nominal, instancia, conectado, módulos en línea/fuera de línea y módulos que bloquean la carga/descarga; por serie también carga/descarga/balanceo permitidos, balanceo ahora y calefacción |
| Alarmas | junto a Historial; un mosaico por cada alarma que conoce el BMS, con *OK*, *Advertencia* (naranja) o *Alarma* (rojo). Por CAN: tensión baja, corriente de carga y descarga alta, desequilibrio de celdas, temperatura de carga alta y baja, temperatura alta y baja, tensión de celda alta y error interno |
| Historial | energía cargada y descargada (kWh), temperatura de celda más alta/baja, salud medida (SoH); por serie también ciclos de carga, descargas, total descargado (Ah), alarmas de sub- y sobretensión y tensiones mín./máx. |

**Cálculos:** diferencia de tensión = celda más alta − más baja (si el BMS no la informa); media de celdas = suma de las
tensiones de celda / número de celdas; potencia = tensión × corriente (si el BMS no la informa); capacidad restante =
capacidad nominal − Ah consumidos (si el BMS no la informa).

La tensión *batería llena a* (CVL) y la tensión de batería también van al control de la pestaña 2.0: con ellas funcionan
la [recarga final hasta la CVL](#recarga-final-hasta-la-cvl) y el campo calculado *Batería llena a* en Ajustes > 4.

La página pide todos los valores al Cerbo al arrancar y luego cada hora (keepalive); entre medias solo llegan
los cambios. La página se actualiza cada 5 segundos.

### 5.1 Salud de la batería

![Salud de la batería](docs/readme/5b-accugezondheid.png)

Una página propia en el menú (`/accugezondheid`, pestaña 9.0). Arriba cinco cifras: **Salud**, **Capacidad** y **A plena potencia** de la última sesión de
aprendizaje, **Rendimiento total** (con los inversores) y **Resistencia interna** de la medición continua por mes. En un PC todo cabe en una pantalla.
Todos pueden mirar; solo un administrador puede iniciar o detener una sesión y aplicar valores.

**Sesión de aprendizaje.** Un ciclo completo, *primero llena, luego vacía y otra vez llena*, mide cuántos Ah caben de verdad en la batería. La primera medición
aprobada es el 100% de salud; las sesiones posteriores se comparan con ella.

| Opción | Funcionamiento |
| --- | --- |
| La más rápida (por defecto) | todos los pasos seguidos, solo con el reposo obligatorio de 30 minutos. Primero cuenta el menor tiempo sin reserva y después el precio más bajo |
| La más barata | las horas más baratas: como mucho 12 horas de espera una vez llena y 4 horas una vez vacía |
| Empezar ahora | empieza enseguida |

1. **Potencia**: descarga a la *Potencia de prueba* (por defecto *Descarga día máx*, después la de la primera medición), carga al máximo del momento (*Carga día máx* o *Carga noche máx*, dentro del límite de la conexión).
2. *Llena* es la tensión de carga (CVL) del JK-BMS. *Vacía* es la celda más baja a 3,00 V (ajustable), o antes si el BMS reduce la potencia casi a cero.
3. **Sin reserva** (rojo): el tiempo en que el SoC está por debajo del *SoC mínimo en espera*. Si la red falla entonces, casi no hay electricidad. Las horas se ven antes en cada opción.
4. Si faltan los precios de mañana, RESS calcula provisionalmente con los de hoy y elige de nuevo en cuanto llegan.
5. Si los Ah cargados y descargados difieren más del 3%, la medición se rechaza. Con otra potencia de prueba u otro valor de vacía con la celda más baja, una medición no es comparable.

La sesión solo empieza si Dynamic ESS está desactivado, no hay un modo manual activo, el JK-BMS da datos recientes sin alarma, las celdas están al menos a 10 °C
y no hay un coche planificado en esas horas. Se detiene sola, y la planificación normal sigue enseguida, con una alarma, celdas demasiado frías, sin
datos del JK-BMS, con Dynamic ESS activado o con un modo manual (en este último caso el panel pregunta primero si puede detener la sesión). La sesión
sobrevive a un reinicio corto de Node-RED.

**Gráfico.** Potencia, corriente y tensión una debajo de otra, medidas por los inversores (vebus por MQTT, media por minuto); de puntos lo previsto. Haz clic en una prueba del
historial para ver su gráfico. La tabla *Rendimiento* compara el lado red y el lado batería de los inversores con el JK-BMS.

**Resultado.** RESS no cambia nada por sí solo: *Aplicar* pone el rendimiento medido o la capacidad medida en Ajustes > 4.

**La medición continua** no controla nada: cada mes RESS suma la energía que entra y sale de la batería (rendimiento) y deduce la resistencia interna de los saltos de corriente.
Los datos se escriben por turnos en `ess_accu_gezondheid_a.json` y `ess_accu_gezondheid_b.json` junto al archivo de ajustes, así siempre queda un archivo bueno tras un corte de luz.
**Botones bloqueados (desde la build 69).** Mientras dura la sesión, todos los demás botones de todas las páginas están en gris. Un clic muestra qué hace la batería, cuándo termina la prueba y un botón
a la sesión. Mirar las páginas, el manual y detener la sesión funcionan como siempre. Las órdenes de la app también se rechazan, con el motivo. Si el coche se está cargando, o hay una sesión de carga prevista en esas horas, la sesión de aprendizaje no empieza.

**Rendimiento de los inversores** (desde la build 77, botón *Por mes*). Para cada mes ves cuánto queda al **cargar** (de la red a la batería), al **descargar** (de la batería a la casa o la red) y en **juntos**, también por potencia. Con ‹ ›
retrocedes hasta 12 meses. RESS lo suma continuamente a partir de la potencia que indican los inversores y de la corriente y la tensión del JK-BMS. Una línea aparece a partir de 5 kWh en ese sentido; los primeros días hay por tanto un guion.
Con medidores que se desvían solo un 2% cada uno, cargar o descargar ya puede equivocarse en unos puntos. Si el JK-BMS mide la corriente demasiado alta o baja, cargar y descargar se desplazan en sentidos opuestos; *juntos* sigue siendo correcto. RESS
no muestra un resultado imposible (más del 100% o menos del 50%) y te pide que compruebes la medición de corriente del JK-BMS. Estas cifras no controlan nada.

Las mediciones por minuto de las 10 últimas sesiones están en `ess_accu_leersessie_<número>.json`.

---

## 6. Ajustes

![Ajustes](docs/readme/6-instellingen.png)

![Ajustes, columnas 5 a 8](docs/readme/6b-instellingen.png)

Nueve columnas, de las que siempre se ven cuatro. Arriba a la derecha en la barra de menú hay dos flechas con las
columnas fuera de la vista entre ellas (haz clic para traerlas a la vista); la flecha izquierda/derecha del teclado también desplaza.
En una pantalla estrecha las columnas van una debajo de otra y no hay flechas. La columna 5 (Acceso) se describe en [7. Acceso](#7-acceso), la columna 6 en [6.5 APIs](#65-apis), la columna 7 en [6.6 Datos](#66-datos), la columna 8 en [6.7 Actualización](#67-actualización), la columna 9 en [6.8 Dispositivos externos](#68-dispositivos-externos). Al abrir aparece un momento *Cargando ajustes…* hasta que todos los campos están llenos.

**Partes desplegables** (desde la build 78). Cada columna consta de partes, como *SoC y horarios* y *Potencias*. Están cerradas al iniciar sesión; haz clic en un título para abrirlo. Puede haber varias abiertas a la vez, y siguen así cuando vas a otra página.
El título indica si hay algo *sin guardar*, si aún tienes que rellenar algo o, con un signo de exclamación, si algo requiere tu atención.

Cada formulario tiene **Guardar** y **Cancelar**. Al guardar se **comprueban primero todos los campos**; si hay un error,
**no** se guarda **nada** y aparece un aviso con todos los errores. Los valores guardados se aplican de inmediato
(los bloques se recalculan) y se guardan en `/data/home/nodered/.node-red/ess_dashboard_instellingen.json`,
así que sobreviven a un reinicio.

### 6.1 Potencia del inversor y SoC

**Ajuste rápido** (desde la build 70) arriba en la columna: elige el tipo de inversor, el número, el fusible principal, los fusibles antes y después de los inversores y la batería. RESS lee el tipo y el número del Cerbo si es posible (MQTT activado) y
calcula el límite de conexión (80% del fusible principal) y las cuatro potencias. Ves la propuesta, con avisos, antes de hacer clic en *Guardar*. Después puedes cambiar cada campo tú mismo. Inversores de hasta 10 kW por unidad.

| Campo | Por defecto | Límites | Significado |
| --- | --- | --- | --- |
| SoC Mínimo DESS (%) | 10 | 5–100 | MinSoC que va al GX en cuanto se activa DESS |
| SoC Mínimo Carga (%) | 10 | 5–100 | MinSoC durante un bloque de carga |
| SoC Mínimo Descarga (%) | 35 | 5–100 | la descarga llega hasta aquí; límite inferior de la planificación de descarga |
| SoC Mínimo Espera (%) | 10 | 5–100 | MinSoC en espera |
| Consigna de red en espera (W) | −50 | ± consigna de espera máx. | consigna en espera (ligeramente negativa = no tomar nada de la red) |
| Modo día (HH:MM) | 06:00 | hora válida | desde aquí rigen las potencias de día |
| Modo noche (HH:MM) | 21:00 | hora válida, distinta del modo día | desde aquí rigen las potencias de noche |
| Carga día máx. (inversor, W) | 13500 | 0 … límite de conexión | potencia de carga de la batería de día |
| Descarga día máx. (inversor, W) | −13500 | −límite de conexión … 0 | potencia de descarga de día (negativa) |
| Carga noche máx. (inversor, W) | 6000 | 0 … límite de conexión | potencia de carga de la batería de noche |
| Descarga noche máx. (inversor, W) | −6000 | −límite de conexión … 0 | potencia de descarga de noche (negativa) |

Las cuatro potencias son **potencias máximas del inversor** (hasta la build 37 eran consignas de red). No pueden superar
el límite de conexión a la red. Junto a cada una está la **Consigna de red** que entonces usa RESS
(solo lectura): al cargar el límite de conexión, al descargar la descarga máx. (con sol se suma la potencia solar, ver
[Descarga con sol](#descarga-con-sol)). En espera rige la consigna de red en espera.

Las unidades están a la derecha dentro de los campos. Cómo se usan: ver
[Cargar y descargar mediante los límites del inversor](#cargar-y-descargar-mediante-los-límites-del-inversor).

**Carga del cargador por la noche**

| Campo | Tipo | Cálculo / significado |
| --- | --- | --- |
| Límite de conexión a red, compra (kW) | entrada, por defecto 13,75 | 1–100 kW; la capacidad de tu conexión a la red. También la consigna de red al cargar |
| Límite de conexión a red (A) | calculado | kW × 1000 / (230 V × 3 fases), por fase. 13,75 kW = 19,93 A |
| Consumo nocturno (kW/hora) | entrada, 0–50 | consumo doméstico medio de la noche pasada, medido de nuevo cada día al inicio del modo día (ver [Consumo nocturno](#consumo-nocturno)). Editable; vacío = no cambiar. Antes de la primera noche completa el campo está vacío y no cuenta |
| Ajustar consumo nocturno automáticamente | interruptor, activado por defecto | desde la build 75. Activado: RESS rellena el consumo nocturno cada mañana. Desactivado: tu valor se mantiene y debajo ves lo que se ha medido |
| Cargador máx. (kW) | calculado | límite de conexión − carga noche máx. − consumo nocturno: lo que queda para el coche de noche cuando la batería carga a plena potencia. Rojo por debajo de 4,14 kW (menos de 6 A por fase, la corriente de carga mínima) |

Ejemplo: 13,75 − 6,00 − 0,80 = **6,95 kW**.

**Tras la descarga (desde la build 63)**

| Campo | Por defecto | Límites | Significado |
| --- | --- | --- | --- |
| Margen consumo doméstico (%) | 10 | 0–50 | RESS reserva tras la descarga este porcentaje de consumo más del previsto (ver [Límite inferior tras la descarga](#límite-inferior-tras-la-descarga)) |
| Guardar siempre suficiente para la casa | desactivado | activado/desactivado | activado: la descarga a la red se detiene siempre en el SoC necesario para el consumo previsto (con margen) hasta la siguiente carga, aunque verter rinda más. Desactivado: el planificador elige por kWh lo que más rinde (verter o guardar) |

### 6.2 Márgenes de ciclo y fórmulas de tarifa

| Campo | Por defecto | Límites | Significado |
| --- | --- | --- | --- |
| Coste Desgaste Batería (€/kWh) | 0,03 | 0–1 | coste de un kWh que pasa por la batería; se resta del precio de venta |
| Diferencia mínima de ciclo (€/kWh) | 0,05 | 0–1 | diferencia mínima entre valle y pico para hacer un ciclo, y para el primer cuarto de hora de descarga |
| Cambiar la hora de inicio desde (€ en total) | 0,02 | 0–5 | desde la build 81: lo que debe rendir en total otro reparto de los cuartos de carga y descarga antes de que la planificación cambie. Es la ventaja sobre toda la planificación, no por kWh. 0 = cambiar con cualquier ventaja |
| Impuesto Eléctrico (€/kWh) | 0,1065 | 0–1 | componente para la propuesta de fórmula |
| IVA (%) | 21 | 0–50 | componente para la propuesta de fórmula (junto a Impuesto eléctrico) |
| Recargo de compra del proveedor (IVA incl., €/kWh) | 0,02 | −0,5–0,5 | componente para la propuesta de fórmula |
| Compensación/recargo de vertido (IVA incl., €/kWh) | 0,02 | −0,5–0,5 | componente para la propuesta de fórmula |
| Factor multiplicador bono solar | 1,10 | 1–2 | componente para la propuesta de fórmula |
| Bono solar máximo al año (kWh) | vacío | vacío o más de 0 | desde la build 78: hasta cuántos kWh vertidos por año natural paga tu comercializadora el bono solar. Vacío = sin máximo. Ver abajo |
| Fórmula compra (p = precio del cuarto) | `p*1.21+0.02+0.1065` | fórmula válida | precio de compra todo incluido |
| Fórmula venta | `p` | fórmula válida | precio de venta fuera de las horas de sol (o siempre, sin bono solar) |
| Fórmula venta (bono solar incluido) | `(p+0.02)*1.10` | fórmula válida | precio de venta durante las horas de sol |

**Fórmulas.** `p` es el precio por cuarto de hora de EnergyZero sin más, en €/kWh (sin IVA). Solo se permiten números, `p`,
`+ - * /` y paréntesis; se puede usar la coma como separador decimal. Las fórmulas se evalúan sin `eval` y se prueban al guardar
con p = 0,1. Una fórmula no válida no se guarda.

Los recargos van después del factor de IVA en la fórmula y son por tanto importes **con IVA incluido**.

Las fórmulas **nunca se reescriben automáticamente**. Si cambias el IVA, el impuesto eléctrico, un recargo o el factor del bono solar,
se guarda y recibes una **propuesta** que puedes adoptar tú mismo:

> compra = `p*(1+iva/100) + recargo de compra + impuesto eléctrico`
>
> venta = `p`
>
> venta con sol = `(p + recargo de vertido) * factor bono solar`

A partir del 1 de enero de 2027 termina en los Países Bajos la compensación entre vertido y compra (salderen). Por eso, desde la build 78 la propuesta y las fórmulas por defecto siguen lo que aplican las comercializadoras para 2027: recibes el precio de mercado sin más, sin IVA ni impuesto eléctrico, y de día se suman el recargo y el bono solar. Tus propias fórmulas se quedan como están: revísalas tú mismo hacia esa fecha con las condiciones de tu proveedor.

**Bono solar máximo** (desde la build 78). Si tu comercializadora paga el bono solar hasta un número de kWh al año, introdúcelo aquí. RESS cuenta por año natural todo el vertido entre la salida y la puesta del sol, también el de la batería, con sus propias mediciones. Al alcanzar el máximo, RESS calcula hasta el 1 de enero con la fórmula de venta normal: en la planificación, en *Estadísticas* y en el programa de venta para VRM.
Debajo del campo ves cuánto se ha usado y de cuántos días no hay mediciones. Si el importe de un cuarto de hora es negativo, el 10% adicional no cuenta; esto solo funciona si tu fórmula tiene la forma `(...)*1.10`.

**Fórmulas a partir de una fecha** (desde la build 75). En la parte *Fórmulas*, haz clic en el texto *Fórmulas a partir de una fecha*; desde la build 78 se abre una ventana. Si tus tarifas cambian, introduce por adelantado la fecha y las tres fórmulas nuevas y haz clic en *Guardar*. Hasta el día anterior incluido valen las fórmulas normales, después estas. Cada cuarto de hora recibe la fórmula de su propio día, en la planificación y en *Estadísticas*.
RESS no rellena nada aquí por sí mismo y avisa en torno al 1 de enero de 2027 si tu fórmula de venta aún contiene el impuesto sobre la energía o el IVA y no has introducido fórmulas nuevas. Cuando las fórmulas ya están en vigor, *Aplicar* las pasa a las fórmulas normales.

**Corregir importes en Estadísticas** (desde la build 75). Si tus fórmulas fueron incorrectas durante un tiempo, corrígelas primero, elige *Desde el* y *Hasta el* y haz clic en *Ver qué cambia*. RESS vuelve a obtener los precios de mercado de esos días y muestra cuántos cuartos de hora reciben otro precio y cuál es la diferencia.
Nada cambia hasta que haces clic en *Corregir*. Los kWh no cambian y se guarda una copia del archivo anterior (`….voor-herstel`). Funciona con la fuente de precios estándar, 400 días como máximo cada vez.

### 6.3 Ubicación y VRM

| Campo | Significado |
| --- | --- |
| ID de sitio VRM | el número de tu instalación en VRM (3–10 dígitos) |
| Token VRM | token de acceso a VRM (al menos 20 caracteres, sin espacios). Se muestra oculto; tras guardar solo ves los 4 últimos caracteres. Dejar vacío = mantener el token actual |
| Dirección | calle, número y localidad |
| Buscar ubicación GPS | busca la dirección en OpenStreetMap (Nominatim, NL/BE/DE) y rellena latitud y longitud; después se busca automáticamente la zona horaria (Open-Meteo) |
| Latitud / Longitud | −90…90 y −180…180; editables a mano |
| Predeterminado | mientras no se guarde una ubicación propia, el flow usa Groninga (Grote Markt, 53,2192 / 6,5680). Guarda tu propia ubicación tras importar |
| Guardar | guarda ubicación y VRM; las horas de sol y la planificación de venta de VRM se recalculan y se envían de inmediato |

Con el ID de sitio y el token, el flow envía la **planificación de precios de venta** a VRM (Dynamic ESS). Sin ID de sitio o token
no se envía nada a VRM y aparece un aviso.

### 6.4 Batería y seguridad

| Campo | Por defecto | Límites | Significado |
| --- | --- | --- | --- |
| SoC máximo al cargar (%) | 100 | 20–100 | la carga se detiene en este SoC (ver [SoC máximo al cargar](#soc-máximo-al-cargar)) |
| Batería llena a (JK-BMS, V) | calculado | | la tensión de carga (CVL) que el JK-BMS indica durante bulk/absorción, por ejemplo 57,00 V. Objetivo de la recarga final |
| Duración máxima de carga al 100% de SoC (minutos) | 60 | 0–240 | cuánto dura como máximo la carga adicional hasta la CVL tras un bloque de carga; 0 = sin carga adicional (véase [Recarga final hasta la CVL](#recarga-final-hasta-la-cvl)) |
| Seguir cargando desde SoC (%) | 100 | 80–100 | desde la build 75: la carga adicional solo empieza cuando la batería ha alcanzado este porcentaje |
| Ajustar duración de carga automáticamente | activado | activado/desactivado | desde la build 75. Activado: RESS ajusta la duración máxima. Desactivado: tu valor se mantiene y debajo se muestra el consejo |
| Seguir cargando coche tras 100% (minutos) | 60 | 0–240 | desde la build 75: cuánto tiempo como máximo sigue cargando el coche tras el 100 % para equilibrar sus celdas; 0 = parar al 100 % |
| Capacidad de batería (al menos 1 kWh) | 32 | 1–1000 | para la planificación y el control de descarga en vivo. Hasta la build 76 incluida podía ser 0. Si todavía es 0, RESS no hace planificación y la batería queda en espera hasta que indiques el tamaño |
| Rendimiento carga+descarga (%) | 100 | 50–100 | rendimiento de ida y vuelta; el precio de venta se multiplica por él |
| Consigna de espera máxima (±, W) | 2000 | 0–5000 | límite para la consigna de espera |
| Consigna segura en caso de error (W) | −50 | −2000…2000 | va al GX cuando un valor no es válido o faltan ajustes |
| SoC mínimo seguro en caso de error (%) | 10 | 5–100 | lo mismo para el MinSoC |
| Consigna neutra al cambiar a DESS (W) | −50 | −2000…2000 | la consigna se pone en este valor en cuanto se activa DESS |
| Modo manual: duración (minutos) | 60 | 1–1440, entre la duración mínima y máxima | cuánto dura un modo manual (botones en Gestión de energía y en la app) |
| Modo manual: duración mínima (minutos) | 15 | 1–240 | límite inferior del modo manual |
| Modo manual: duración máxima (minutos) | 240 | 15–1440 | límite superior; también el límite para alargar |
| Modo manual: paso alargar/acortar (minutos) | 15 | 1–120 | paso de los botones +15/−15 |

La duración mínima no puede ser mayor que la máxima, y la duración debe estar entre ambas.

**Límites GX y modo ESS** (de nuevo en la columna 4 desde la build 78)

| Campo | Significado |
| --- | --- |
| Techo GX carga (-1 = sin límite, W) | `/Settings/CGwacs/MaxChargePower` fuera de los bloques de carga y descarga |
| Techo GX inversor (-1 = sin límite, W) | `/Settings/CGwacs/MaxDischargePower` fuera de los bloques de carga y descarga |
| Vertido máx. GX (-1 = sin límite, vacío = no cambiar, W) | `/Settings/CGwacs/MaxFeedInPower` |

Para los campos GX: −1 = sin límite, 0 a 30000 W, **vacío = no cambiar**. Solo se escribe cuando el valor
cambia de verdad. Los dos **techos** son los valores que tiene el Cerbo fuera de los bloques y con Dynamic ESS; durante un
bloque de carga o descarga, el control ajusta él mismo el Cerbo más bajo (nunca por encima del techo). Si cambias un techo durante un
bloque, se guarda y se escribe tras el bloque. En el primer arranque de la build 38 el flow toma los valores actuales
del Cerbo como techo.

**Modo ESS en el GX** muestra el modo ESS actual y los límites del Cerbo:

- *OK: Optimized without BatteryLife* (modo 10–12) es el modo correcto;
- *AVISO: Keep batteries charged* (9): los flows no controlan bien entonces;
- *AVISO: Optimized with BatteryLife*: BatteryLife ajusta el MinSoC por su cuenta.

**Carga completa semanal** (desde la build 74, desactivada por defecto, debajo del formulario con su propio botón *Guardar*)

| Campo | Por defecto | Opciones | Significado |
| --- | --- | --- | --- |
| Carga completa semanal | desactivado | activado/desactivado | una vez por semana al 100 % y después a la tensión de carga, para que el JK-BMS pueda equilibrar las celdas. Tiene prioridad sobre el *SoC máximo al cargar* |
| Día preferido | ninguno | lunes a domingo | el día en que RESS prefiere hacerlo |
| Como máximo después de (días desde la última carga completa) | 14 | 7 a 14 | pasados estos días se hace en cualquier caso, aunque sea caro |

- Si el día preferido ya hay una carga prevista, o si cargar del todo apenas cuesta más, RESS sigue cargando ese día hasta el 100 %. Si el día es caro y no hay ninguna carga prevista, RESS lo pasa a un día adecuado.
- El recuadro de abajo muestra cuándo estuvo la batería realmente llena por última vez, con la diferencia entre celdas, cuándo volverá a ocurrir y cuánto cuesta de más aproximadamente. Si se aplaza, se vuelve naranja e indica desde qué día y por qué.
- *Realmente llena* son 30 minutos a la tensión de carga con una diferencia entre celdas de 10 mV como máximo; si no, 60 minutos. Sin JK-BMS cuentan 60 minutos al 100 %. Una batería que se llena sola, por ejemplo con el sol, también cuenta.
- RESS no lo hace durante una sesión de aprendizaje, con RESS apagado o con Dynamic ESS activado. Si no se consigue, RESS lo intenta en un próximo día adecuado.

---

### 6.5 APIs

La columna 6 tiene dos bloques desplegables. La cabecera muestra la fuente con el último estado (verde OK, naranja atención, rojo error).
Cada bloque tiene **Probar** (una petición con los campos rellenados, aún sin guardar; no cambia nada), **Guardar** y
**Predeterminado** (devuelve los campos a EnergyZero o Meteoserver; solo se usa tras Guardar). Las claves solo se guardan en el Cerbo
(en memoria y en el archivo de ajustes), nunca en los flows ni en git. El panel solo muestra los 4 últimos caracteres;
un campo de clave vacío al guardar = mantener la clave guardada, *Borrar clave* la elimina.

**Precios de la electricidad**

| Campo | Por defecto | Significado |
| --- | --- | --- |
| Nombre de la fuente | EnergyZero | para avisos y el panel |
| Plantilla de URL | `https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval={interval}&energyType={energietype}` | marcadores `{datum}` (fecha), `{interval}`, `{energietype}` (tipo de energía), `{key}`; debe empezar por `http(s)://` y contener `{datum}`. Una plantilla antigua con `INTERVAL_QUARTER` también funciona |
| Formato de fecha | dd-mm-yyyy | o yyyy-mm-dd, dd/mm/yyyy |
| Tipo de energía | ENERGY_TYPE_ELECTRICITY | para `{energietype}` |
| Intervalo cuarto de hora / hora (respaldo) | INTERVAL_QUARTER / INTERVAL_HOUR | hora = respaldo cuando los precios por cuarto de hora aún no están disponibles (cada hora = 4 cuartos de hora) |
| Clave API / Clave como cabecera | vacío | campo de cabecera vacío = la clave va en la URL mediante `{key}` |
| Ruta a la lista / Campo de hora / Campo de precio | base / start / price.value | dónde están los precios en la respuesta (puntos para campos más profundos). Hora como texto ISO o tiempo unix |
| Unidad de precio | €/kWh | o €/MWh, ct/kWh (convertido a €/kWh) |
| Aún no disponible: código de estado / texto | 404 / do not span | detecta "precios por cuarto de hora aún no publicados" |

Guardar vuelve a obtener los precios de inmediato con la nueva fuente. Las horas de obtención siguen igual (ver [Obtener precios](#obtener-precios)).
El precio es el precio de mercado sin más (p); el IVA, el recargo y el impuesto los calculan las fórmulas de la columna 2. El campo URL de precios de la app escribe la misma plantilla.

**Previsión solar**

| Campo | Por defecto | Significado |
| --- | --- | --- |
| Obtener previsión solar | desactivado | activado = obtener según *Obtener cada* |
| Nombre de la fuente / Plantilla de URL | Meteoserver / `https://data.meteoserver.nl/api/solar.php?lat={lat}&long={lng}&key={key}` | marcadores `{lat}`, `{lng}`, `{postcode}` (de la dirección de la columna 3) y `{key}` |
| Clave API | | tu propia clave de meteoserver.nl (gratis: 500 peticiones al mes) |
| Obtener cada | 2 horas | 1, 2, 3, 4 o 6 horas; tras un error de nuevo como muy tarde en 1 hora |
| Ruta a la lista / Campo de hora (unix s) / Campo de irradiancia (W/m²) | forecast / time / gr_w | cada valor vale para la hora que termina en ese momento |
| Rendimiento del sistema | 85% | parte de la radiación que se convierte en electricidad. Con *Ajustar automáticamente* (desactivado por defecto), RESS lo acerca cada noche un 2% como máximo a la producción medida, a partir de 5 días útiles. Los días con los inversores limitados no cuentan |
| Paneles por orientación | | N, E, S, O y Tejado plano activado/desactivado, por orientación potencia (Wp) e inclinación (por defecto 35°, tejado plano 0°) |

Por hora el flow (pestaña 1.0, grupo 1.5) calcula la posición del sol a la media hora, separa la irradiancia en luz directa y
difusa (difusa 25% con cielo despejado hasta 100% con cielo totalmente cubierto), la convierte al plano de los paneles por
orientación y multiplica por Wp y rendimiento. La prueba muestra el lugar, el número de valores horarios y los kWh previstos para hoy
(resto del día), mañana y pasado mañana. La previsión se usa en la planificación continua (desde la build 61), en la previsión de Estadísticas (desde la build 60), en *Sol previsto* y en la línea Producción solar de Gestión de energía y en la carga inteligente (desde la build 64).

### 6.6 Datos

![Copia de seguridad](docs/readme/6c-backup.png)

![Registro](docs/readme/6d-logboek.png)

| Parte | Funcionamiento |
| --- | --- |
| Copia de seguridad (antes *Exportar*) | Pone todos los ajustes, el token VRM, las claves API, los códigos de Authenticator y tu propia cuenta en un archivo, cifrado con tu PIN. Las estadísticas y las demás cuentas no se incluyen. Eliges dónde: en el Cerbo (5 como máximo), en una memoria USB o tarjeta SD, o en este ordenador o teléfono. En la lista marcas copias para restaurarlas, descargarlas, copiarlas o borrarlas; con *Añadir archivo* añades una de tu ordenador. Si ya hay 5, eliges tú cuál se puede borrar; RESS nunca borra una por sí solo. Solo para un Administrador, con el módulo de acceso 1.2.9. No compartas el archivo |
| Importar (desde la build 70) | Abre una copia con tu propio PIN o si no pide el PIN del archivo (5 errores = esperar 15 minutos), muestra cada diferencia con los ajustes actuales (o *Sin diferencias*) y pregunta *¿Estás seguro?*; nada cambia hasta *Continuar*. Restaurar desde la lista funciona igual. En la primera instalación, *Importar una copia de seguridad* está en cada pantalla |
| Tarjeta SD (desde la build 73) | Si hay una tarjeta SD en el Cerbo, RESS guarda en ella cada noche después de las 02:00 una copia de tu historial. Ves el estado, el espacio libre y la última copia. *Recuperar el historial de la tarjeta* solo añade lo que falta en el Cerbo. *Retirar la tarjeta SD* la prepara para sacarla: espera a *Puedes sacar la tarjeta*. Si la tarjeta no está, no se puede leer o escribir, o está al 75%, un Administrador recibe una ventana al iniciar sesión. RESS solo escribe en su propia carpeta `ress-backups`. Una tarjeta nueva se prepara una sola vez, ver [INSTALL.es.md](INSTALL.es.md#8-datos-copia-de-seguridad-y-eliminación) Los gráficos de carga del coche (`laden_*.jsonl`) se incluyen desde el módulo de acceso 1.3.0. **Conservar en la tarjeta SD** (desde la build 78): 1, 2, 5 años (por defecto) o *Ilimitado*, para todo lo que hay en la tarjeta: historial, gráficos de carga y registro. Después se borra el mes más antiguo, antes solo si la tarjeta está llena al 90%. RESS nunca borra copias de seguridad. También se indica cuándo estará casi llena según la previsión. |
| Registro (desde la build 74) | Si hay una tarjeta SD en el Cerbo, RESS lleva en ella un registro: cada intento de obtener precios, cada planificación con su motivo, lo previsto junto a lo hecho por cuarto de hora, las mediciones cada minuto, las órdenes al Cerbo, el manejo, los ajustes cambiados, los reinicios y los avisos. Desde la build 81 hay también una línea cuando hay una carga prevista pero la batería sigue sin cargar después de 2 minutos. RESS escribe una vez cada cuarto de hora, en `ress-backups/logboek/`. Con el botón *Registro* eliges un día y un tipo de líneas y descargas un día o un periodo (31 días como máximo cada vez). Cuánto se conserva lo eliges en la tarjeta SD; un año son unos 150 MB. No contiene PIN, claves, nombres de cuenta ni dirección. Sin tarjeta no hay registro y nada cambia en el control. Solo para un Administrador, con el módulo de acceso 1.2.9 |
| Fuente de estadísticas | *Cerbo (mediciones propias)* (por defecto) o *VRM*. Con Cerbo, VRM solo se usa para un periodo sin mediciones propias |
| Conservar en el Cerbo (antes *Revisar hasta*) | 1, 3 o 6 meses, 1 año (por defecto), 2 o 5 años, o *Ilimitado*. Después se borra del Cerbo el mes más antiguo. Con una tarjeta SD insertada, solo cuando ese mes ya está en ella (desde la build 78, con el módulo de acceso 1.5.0) |
| Almacenamiento máximo | 10, 25 (por defecto), 50 o 100 MB. Por encima se borra cada vez el archivo mensual más antiguo (nunca el mes actual) y aparece un aviso |
| Almacenamiento | usado (MB y número de archivos mensuales, con una barra hasta el máximo), datos más antiguos, tamaño previsto con el plazo elegido, cuándo estará casi lleno según la previsión, espacio libre en el Cerbo |
| Guardar | si la nueva elección borra datos, primero *¿Continuar?* con Sí/No |
| Obtener historial de VRM | 7, 30 o 90 días o 1 año: completa los días que aún no tienen mediciones propias (completas) con los valores por cuarto de hora de VRM (no cargador VE ni SoC). Las mediciones propias siempre tienen prioridad. Una petición por día, 2 segundos entre ellas. Debajo del botón ves el progreso, qué falla si es el caso (por ejemplo, un token rechazado) y al final desde qué fecha hay datos |

La comprobación de plazo y máximo se ejecuta tras cada cuarto de hora completado, cada noche a las 00:20 y tras Guardar.

**Escritura segura** (desde la build 73): RESS escribe primero los ajustes y las estadísticas en un archivo temporal y después le da su nombre definitivo. Si se va la luz, el archivo anterior queda intacto. Si aun así un archivo no se puede leer, se guarda aparte y nunca se sobrescribe, con un aviso.

### 6.7 Actualización

Determina con qué frecuencia las pantallas y la app reciben datos nuevos, y muestra cuántos datos gasta eso. El consumo por opción sale de una medición de tu propia instalación.

| Parte | Funcionamiento |
| --- | --- |
| Panel y aplicación | por página 5, 10, 15 o 30 segundos, 1 o 5 minutos (Ajustes desde 10 segundos). Un botón o formulario actúa siempre al momento; tras un clic, la página se actualiza a toda velocidad durante 8 segundos |
| Actualizar solo la página abierta | activado por defecto: solo recibe datos una página que esté abierta en alguna pantalla. Una página que abres está al día enseguida: tras iniciar sesión, todas las páginas se cargan una vez de antemano (unos 0,1 a 0,3 MB) |
| App | sigue los mismos tiempos que el panel cuando es posible: estado y cargador por página, mensajes grandes como máximo cada 15 o 60 segundos. Si no hay nada abierto en la app, el estado llega cada minuto y el resto cada 5 minutos. Una app más antigua mantiene el ritmo de la build 68. Las columnas *Panel* y *App* muestran el consumo por hora de la página abierta |
| Internet | *Previsión solar* cada 1, 2, 3, 4 o 6 horas, el mismo ajuste que en la columna 6. Los precios de la electricidad y el plan de venta para VRM tienen horas fijas |
| Medición y control | fijo: medir cada 5 segundos, controlar los inversores cada 15 segundos. Ocurre en el Cerbo y no gasta datos |
| Previsto por día | indica cuántas horas están abiertos el panel y la app; *Total del día* es una estimación, con *como máximo* porque cuenta la página más pesada |
| Guardar, Por defecto | *Por defecto* rellena los valores por defecto, *Guardar* los guarda |

### 6.8 Dispositivos externos

![Dispositivos externos](docs/readme/6e-apparaten.png)

La columna 9 (desde la build 78, solo para un Administrador) muestra lo que mide un dispositivo tuyo, por ejemplo un ESP32 en tu bomba de calor, tu ventilación o un sensor en el jardín.

- El dispositivo se anuncia solo por MQTT en el GX e indica qué valores tiene. Haz clic en *Vincular un dispositivo* y elígelo de la lista. Después aparecen los valores, con la hora de la medición. Se pueden vincular diez dispositivos como máximo.
- **No se controla nada.** RESS solo muestra los valores y no los usa en la planificación. Un valor que requiere atención aparece en naranja con *atención*.
- RESS reconoce solo una bomba de calor con ESPAltherma.
- En el mismo bloque está *Nivel de batería del coche (OBD2)*: la *Clave del lector* para el ESP32 y cuánto tiempo vale una medición. Los dongles se vinculan en la página [Cargador VE](#44-carga-inteligente). Para esto hace falta el módulo de acceso 1.5.0.
- ¿Construyes tú un dispositivo? Las reglas para el firmware están en [docs/apparaat-firmware.md](docs/apparaat-firmware.md) (en inglés).

## 7. Acceso

Inicio de sesión en el panel con **cuentas**, un **PIN** y, para administradores, un **código Authenticator** (Google o Microsoft
Authenticator). La comprobación se hace en el Cerbo, no solo en el navegador. Esto solo funciona con el **módulo de acceso** en el
Cerbo; la instalación y el acceso de emergencia están en [INSTALL.es.md](INSTALL.es.md#6-módulo-de-acceso-inicio-de-sesión-opcional). Sin módulo, o mientras el
interruptor *Toegang* (acceso) esté desactivado (por defecto), el panel funciona como siempre, sin iniciar sesión.

### 7.1 Pantalla de inicio

![Inicio de sesión](docs/readme/7-inloggen.png)

- Quien no ha iniciado sesión ve la pantalla de inicio *RESS dashboard – Elige tu cuenta* con un mosaico por cuenta activa
  (invitados solo si *Permitir cuentas de invitado* está activado). La pantalla de inicio sigue el idioma del panel.
- Tres roles: **Administrador** (todo, también Ajustes y Acceso), **Usuario** (ver y manejar, sin Ajustes) e
  **Invitado** (solo ver).
- Administrador: primero el código de 6 cifras del Authenticator (si *Activar Authenticator* está activado), luego el PIN.
  Usuario e invitado: solo el PIN. Si *Pedir PIN* está desactivado, basta con elegir una cuenta.
- 5 códigos o PIN erróneos = esa cuenta bloqueada 15 minutos (candado en la lista Cuentas).
- Una sesión sigue siendo válida mientras el panel esté abierto (hasta 1 hora después del último contacto). Bajo el texto de build del
  menú lateral se indica quién ha iniciado sesión.
- Un invitado lo ve todo, pero los botones, interruptores y formularios están en gris (*Solo ver* en el menú lateral). El Cerbo descarta
  las acciones de un invitado, aunque alguien eluda el navegador. La elección de idioma y los periodos de Estadísticas sí funcionan.
- Un usuario no ve *Ajustes* en el menú lateral; el Cerbo descarta las acciones sobre los widgets de Ajustes de un
  usuario (lista en la pestaña 0, *Toegang: taal, kijken en meldingen*).
- **Primer inicio de sesión** (desde la build 76, módulo de acceso 1.4.0): en una cuenta creada por un administrador eliges primero tu propio PIN, tu fecha de nacimiento y una de las cinco preguntas de seguridad.
  A una cuenta existente solo se le piden los datos de recuperación; con *Más tarde* lo saltas. Un invitado puede dejarlos vacíos.
- **¿Has olvidado tu PIN?** (desde la build 76) está debajo del PIN, también en la pantalla de bloqueo. Si la fecha de nacimiento y la respuesta son correctas, eliges enseguida un PIN nuevo. El anterior deja de valer y los demás dispositivos
  tienen que iniciar sesión de nuevo. Si hay un error, RESS no dice cuál de los dos datos es incorrecto. 3 errores = una hora de espera, y otros 3 en el mismo día = solo a través de un administrador. El inicio de sesión normal sigue funcionando.
  - *Ya no me acuerdo*: todos los administradores reciben una ventana y una barra arriba en cada página. Quien hace clic en *Ir a las cuentas* se encarga; a los demás les desaparece el aviso durante 15 minutos. *Crear PIN provisional*
    muestra una sola vez un PIN de 6 cifras, que das tú mismo. Funciona 24 horas como máximo, hasta que el usuario elija su propio PIN.
  - Un administrador solo puede hacerlo por su cuenta si el Authenticator está activado, y entonces también con un código. Si no, otro administrador crea el PIN provisional, o se hace mediante Node-RED: ver [INSTALL.es.md](INSTALL.es.md#6-módulo-de-acceso-inicio-de-sesión-opcional).
  - La fecha de nacimiento y la respuesta se guardan juntas como un solo hash. Nadie puede leerlas, no aparecen en el registro ni forman parte de una copia de seguridad. Una copia sigue necesitando el PIN con el que se creó.
- **Solicitar acceso** (si *Permitir solicitudes de acceso* está activado): enlace bajo las cuentas. Formulario con nombre, PIN (2x)
  y una explicación (opcional). La solicitud es una cuenta inactiva hasta que un administrador la apruebe o la rechace; no caduca.
  Como máximo 3 solicitudes abiertas, 1 cada 10 minutos por dispositivo, cuentan para las 10 cuentas. Cada solicitud aparece en las notificaciones.
- Abajo en la pantalla de inicio aparece `RoboSoftNL 2026 © · Pre-release 1.0.0 · Build N · Release DD-MM-AAAA` (desde la build 64, con el módulo de acceso 1.2.4; con un módulo más antiguo solo `RoboSoftNL 2026 ©`).
- **Importar una copia de seguridad** (desde el módulo de acceso 1.2.7): aparece hasta que un Administrador inicia sesión por primera vez. Primero inicias sesión como Administrador y después la pantalla de importación se abre sola. Desde la build 76, en un Cerbo vacío RESS pregunta por sí mismo si quieres restaurar una copia encontrada (Cerbo, tarjeta SD o memoria USB) y, tras iniciar sesión, si también puede recuperar el historial de la tarjeta SD.
- **Ver demo** (desde el módulo de acceso 1.2.6): abre la demo con datos inventados, sin PIN. El enlace solo aparece si `ress-dashboard-demo.html` está junto al módulo en el Cerbo, ver [INSTALL.es.md](INSTALL.es.md#6-módulo-de-acceso-inicio-de-sesión-opcional).

### 7.2 Bloquear y Cerrar sesión

- Abajo en el menú lateral, bajo *Ajustes*, hay dos botones (solo cuando alguien ha iniciado sesión):
  - **Bloquear** (azul): el panel pasa a la pantalla de bloqueo del mismo usuario. Solo hace falta el PIN,
    no hay que elegir cuenta. Si no ha habido actividad durante más de **1 hora**, primero también el código Authenticator (si está activado).
    Los PIN erróneos cuentan para el bloqueo (5 errores = 15 minutos). Tras 12 horas bloqueado la sesión caduca.
  - Lo mismo con **2x flecha derecha**, manteniendo la segunda pulsación medio segundo.
  - **Otra cuenta** (desde el módulo de acceso 1.2.5) aparece debajo de cada PIN y código del Authenticator, también en la pantalla de bloqueo. Allí
    cierra la sesión del usuario bloqueado y muestra la selección de cuenta; el inicio de sesión pasa después por todos los controles normales.
  - **Cerrar sesión Administrador**, **Cerrar sesión Usuario** o **Cerrar sesión Invitado** (rojo): pregunta *¿Estás seguro?* con **Sí** / **No**; Sí termina la sesión y muestra la pantalla de inicio.
- **Código Authenticator recordado**: tras un código correcto el Cerbo lo recuerda para ese navegador y esa cuenta (cookie `ress_code`).
  Cerrar sesión y volver a entrar, o desbloquear, dentro de **1 hora desde la última actividad** solo pide entonces el PIN.
  Otro dispositivo o navegador, otra cuenta, más de 1 hora inactivo, un PIN nuevo u otro rol = de nuevo el código.
- **Bloqueo automático** tras el tiempo de *5. Acceso* sin actividad (hacer clic, escribir, mover, desplazar). Un
  panel invisible cuenta como sin actividad: el ordenador bloqueado manual o automáticamente, salvapantallas,
  otra pestaña o minimizado. Tras la suspensión cuenta el tiempo suspendido. El Cerbo también lo controla por su cuenta, así que
  también funciona cuando el navegador está cerrado o dormido.
- Mientras el panel está bloqueado, el navegador no recibe datos y el Cerbo rechaza cualquier acción.
- Bloquear solo funciona con *Pedir PIN* activado (si no, no hay nada con lo que desbloquear); entonces el botón está oculto.

### 7.3 Ajustes > 5. Acceso

| Parte | Funcionamiento |
| --- | --- |
| Pedir PIN | Pide el PIN al iniciar sesión. Solo se puede desactivar si el Authenticator está desactivado. |
| Activar Authenticator | Los administradores confirman con un código Authenticator. Solo es posible si hay al menos un código vinculado; activa también *Pedir PIN*. |
| Cuentas | Ventana con Nombre, Rol, Activo (interruptor), Último uso y ✎ (editar). Arriba el bloque **Solicitudes** (naranja) con nombre, fecha, explicación, una elección de rol (Invitado, Usuario o Administrador), **Aprobar** y **Rechazar**. *Cuenta nueva*: nombre, Administrador, Usuario o Invitado, PIN (4 a 8 cifras, 2x, con ojo), Activo. Al editar: PIN vacío = no cambiar. Como máximo 10 cuentas; siempre debe haber al menos un administrador activo. |
| Crear PIN provisional (desde la build 76) | En la ventana Cuentas, en *PIN olvidado* o en ✎. Para tu propia cuenta tiene que hacerlo otro administrador. |
| Permitir cuentas de invitado | Todos los invitados activados o desactivados a la vez (desactivado = invitados desconectados de inmediato). |
| Solicitudes | Abre la ventana Cuentas; el número naranja es el número de solicitudes abiertas. |
| Permitir solicitudes de acceso | Muestra el enlace *Solicitar acceso* en la pantalla de inicio (por defecto desactivado). Las solicitudes existentes se mantienen si lo desactivas. |
| Bloquear automáticamente tras | Lista: 5, 10, 15 (por defecto), 30 o 60 min, o Nunca (solo con el botón). Solo funciona con *Pedir PIN* activado. |
| Actualizar Authenticator | Ventana con como máximo 5 códigos QR: *Código QR x de y* con fecha, nombre, Nuevo/Anterior/Siguiente/Borrar. Un código nuevo muestra el código QR y la clave; tras *Vincular* con un código de la app pasa a **Activo** y el código QR ya no se puede ver. *Cerrar ventana* guarda el nombre y muestra los cambios durante 5 segundos. Marca verde = al menos un código vinculado. |
| Instalar / actualizar el módulo (desde la build 70) | Aparece si falta el módulo de acceso en el Cerbo o si es anterior a 1.5.1. Si es anterior, el panel también abre solo *Ajustes* con una ventana (solo para un Administrador; *Más tarde* la cierra hasta que vuelvas a abrir el panel; una vez colocado el módulo, ese botón se llama *Cerrar*). Instala el módulo con un clic, con una copia de lo que había, o muestra los pasos por SSH. Después apagar y encender Node-RED una vez en el GX. |
| Instalar el archivo QR (desde la build 78) | Aparece si el módulo está bien, pero falta en el Cerbo el archivo de los códigos QR. Un clic lo repone. |

Abajo hay un resumen (número de cuentas, administradores, usuarios, invitados, Authenticators vinculados, solicitudes abiertas, sesiones bloqueadas) y quién ha iniciado sesión.
Si el acceso está desactivado, los interruptores están en gris con una explicación; Cuentas y Authenticator se pueden preparar ya.
Solo un administrador puede cambiar esto. Cada cambio aparece en las *Últimas notificaciones*.

### 7.4 Node-RED, pestaña 0. Toegang

- **0.0 Hoofdschakelaar RESS** (interruptor principal RESS, desde la build 69): *RESS AAN* / *RESS UIT* (encendido/apagado), ver [Interruptor principal RESS](#interruptor-principal-ress).
- **0.1 Toegang aan of uit (acceso activado o no, inicio de sesión)**: *Toegang AAN* / *Toegang UIT* (acceso activado/desactivado, por defecto DESACTIVADO). ACTIVADO solo es posible con un administrador activo.
  Es también el **acceso de emergencia** cuando el panel ya no es accesible.
- **0.2 Interruptores**: *Pincode vragen* (pedir PIN), *Authenticator* y *Gastaccounts* (cuentas de invitado) ACTIVADO/DESACTIVADO, con las mismas reglas que el panel.
  Los estados aparecen como estado de nodo bajo las funciones. *Automatisch vergrendelen* (bloqueo automático) muestra el tiempo elegido y el número de sesiones
  bloqueadas; con *Vergrendelen na 15 min* / *Vergrendelen nooit* también se puede ajustar aquí.
- **0.3 Conexión**: pasa el idioma a la pantalla de inicio, indica qué widgets pueden usar los invitados y cuáles solo los administradores
  (Ajustes), y pone las notificaciones del módulo en la lista de notificaciones.

### 7.5 Cuentas desde la app

| Topic | Dirección | Contenido |
| --- | --- | --- |
| `robosoft/ress/accounts/lijst` | a la app (retained) | `accounts` (id, naam, rol, actief, laatst, geblokkeerdMin), `aanvragen` (id, naam, toelichting, aangevraagd), `aanvragenToestaan`, `rollen`, `gast`, `toegang`, `pincode`, `auth` |
| `robosoft/ress/accounts/opdracht` | desde la app | `actie` (nieuw, wijzig, actief, verwijder, goedkeuren, afwijzen), `id`, `naam`, `rol` (beheerder, gebruiker, gast), `pincode`, `actief`, `ref` y `beheerder` {`naam`, `pincode`} |
| `robosoft/ress/accounts/antwoord` | a la app | `ok`, `fout`, `actie` (también `pincode`), `ref`, con `pincode` también `geblokkeerdMin` y `over` |
| `robosoft/ress/accounts/inloggen` | desde la app | `id` o `naam`, `pincode`, `code` (administrador si *Activar Authenticator* está activado), `apparaat`, `ref`; con `alleenCode` = true solo comprobar el código, después enviar `bewijs` junto con el PIN (módulo 1.2.3) |
| `robosoft/ress/accounts/inloggen/antwoord` | a la app | `ok`, `fout`, `id`, `naam`, `rol`, `code` (el código era necesario), `alleenCode`, `bewijs` (tras un código correcto, válido 5 minutos), `geblokkeerdMin`, `over` (intentos restantes), `ref` |
| `robosoft/ress/accounts/pincode` | desde la app | cambiar el propio PIN: `id` o `naam`, `oud`, `nieuw` (4-8 cifras), `apparaat`, `ref`; respuesta en `accounts/antwoord` |
| `robosoft/ress/toegang/gast` | desde la app | `aan` (true/false), `ref` y `beheerder` {`naam`, `pincode`} |

Cada orden de la app debe incluir el nombre y el PIN de un administrador activo (cuenta para el bloqueo). Solo mientras
no haya aún ningún administrador activo puede la app crear el primero sin comprobación. Los PIN solo se pueden establecer, nunca
leer. Iniciar sesión y cambiar el propio PIN funcionan sin administrador, con el mismo bloqueo que la pantalla de inicio (5 errores =
15 minutos, compartido con el panel); también funcionan cuando el acceso está desactivado. Un PIN cambiado se aplica de inmediato, también en
el panel (quien haya iniciado sesión allí con esa cuenta debe volver a entrar). Solo en vivo: sin conexión con el Cerbo no hay cambios.
Solicitar acceso solo es posible en la pantalla de inicio del panel; aprobar y rechazar también en la app. La app es un proyecto aparte: [RESS-App](https://github.com/Robje72/RESS-App).

---

## Entre bastidores: así calcula RESS

### Cambiar entre DESS y RESS

- **DESS activado:** DESS Mode 1 al GX, el *SoC mínimo DESS* a `MinimumSocLimit`, la consigna de red a la
  *consigna neutra* (para que no quede ninguna consigna antigua de RESS), y un posible modo manual termina.
  Después RESS ya no escribe nada en la consigna ni en el MinSoC.
- **DESS desactivado:** DESS Mode 0 y RESS toma el control (obtener precios, calcular bloques, enviar cada 15 s).
- Si DESS se cambia en VRM o en el GX, la pestaña 1.0 lo detecta mediante `/Settings/DynamicEss/Mode` y el
  panel lo sigue. Tras un cambio propio, el estado leído se ignora durante 10 s, para que un valor antiguo no deshaga la elección.

### Horas de sol y planificación de venta a VRM

Cada noche a las 00:05 (y al arrancar o tras un cambio) la pestaña 1.0 calcula la salida y la puesta del sol para la
ubicación ajustada (algoritmo estándar de posición solar, altura solar −0,833°). La salida se redondea **hacia arriba** y la puesta
**hacia abajo** al cuarto de hora. Con el bono solar activado, la planificación de venta queda así:

| Desde | Hasta | Fórmula |
| --- | --- | --- |
| 00:00 | salida del sol | venta |
| salida del sol | puesta del sol | venta con bono solar |
| puesta del sol | 00:00 | venta |

Esta planificación va para todos los días de la semana como `sellPriceFormulaSchedule` a la API de VRM (`PATCH …/dynamic-ess-settings`).
Si el token y el ID de sitio aún no están cargados justo después del arranque, el flow espera hasta 60 s. Un error (por ejemplo HTTP 401/403:
token o ID de sitio no válido) aparece en las notificaciones.

### Obtener precios

- La fuente se ajusta en [6.5 APIs](#65-apis) (por defecto EnergyZero).
Desde la build 63:

| Momento | Hoy | Mañana |
| --- | --- | --- |
| Arranque de Node-RED | obtener si faltan los precios (o hay precios por hora) | entre las 13:00 y las 21:00 un intento inmediato; después de las 21:00 también un intento si faltan los precios por cuarto de hora |
| 00:00 – 13:00 | nada, salvo que falten los precios | nada (estado *se obtiene a partir de las 13:00*) |
| 06:00 | precios por hora porque los precios por cuarto de hora no habían llegado ayer a las 21:00: un intento más | – |
| 13:00, 14:00 … 21:00 | 13:00: ¿aún precios por hora? Entonces un (último) intento más | cada hora en punto, hasta que lleguen los precios por cuarto de hora |
| *Recalcular*, *Guardar* | obtener de inmediato | obtener de inmediato, solo a partir de las 13:00 |

- Si la fuente responde a los precios por cuarto de hora con 404 *prices do not span the whole requested date* (aún no publicados), se
  obtienen una vez los **precios por hora** (cada hora = 4 cuartos de hora con el mismo precio) y se planifica con ellos. Si los
  precios por cuarto de hora llegan más tarde, sustituyen a los precios por hora y se vuelve a planificar (desde el cuarto de hora en curso).
- A las 21:00 aún sin precios por cuarto de hora: aviso *se mantienen los precios por hora, un intento más a las 06:00*. Si a las 06:00 tampoco: uno más
  a las 13:00; después el día se queda con precios por hora. Precios por cuarto de hora llegados al fin: aviso *llegados al fin, planificación renovada*.
- Si un día tiene precios por hora o por cuarto de hora está en la propia tabla de precios (`uurprijs` por cuarto de hora), así que también se sabe tras un reinicio.
- Un error de red u otro error para *mañana* cuenta como intento; la siguiente hora en punto es la repetición.
- En caso de error para *hoy* sin precios: 3 intentos por ronda con 5 minutos entre ellos, 45 minutos de espera tras una ronda fallida,
  como máximo 3 rondas (9 intentos, unas 2 horas). Desde la build 74, RESS sigue después cada cuarto de hora hasta que lleguen los precios.
- **Tras un reinicio (build 74)** los precios de hoy y de mañana vuelven a estar enseguida: RESS los guarda en `ress_geheugen.json`, junto con la previsión solar, un modo manual, el objetivo del bloque de carga en curso y los últimos 50 avisos.
  Las tarifas se calculan con tus fórmulas de ahora. Si cambias de fuente de precios, RESS lo vuelve a obtener todo.
- **Vigilante (build 74).** Cada minuto RESS comprueba si están los precios y la previsión solar. Si falta algo, *RESS*, *Estadísticas* > Mañana y los últimos avisos dicen qué falta, por qué, cuándo es el próximo intento y qué hace RESS mientras tanto.
  Para mañana el aviso llega a partir de las 15:00. Cuando se resuelve, un aviso dice que ya han llegado.
- Hasta la build 62 incluida se pedían cada hora hoy y mañana (también de noche), cada día a las 16:30, y con precios por hora cada 15 minutos hasta las 21:00.
- Solo se usan los cuartos de hora que caen realmente en ese día. En los días de cambio de hora son 92 o 100.
- Cada noche a las 00:15 se limpian las tablas anteriores a ayer.

Por cuarto de hora se calculan: **compra** = fórmula compra(p), **venta** = fórmula venta(p), o con bono solar entre
la salida y la puesta del sol si el bono solar está activado.

### Planificación continua (desde la build 61)

El nodo *Doorlopende planning (vandaag en morgen)* (planificación continua, hoy y mañana) de la pestaña 2.0 recalcula tras cada nueva tabla de precios, tras *Recalcular* y cada
5 minutos. La antigua planificación por día (hasta la build 60 incluida) se eliminó en la build 77.

1. **Línea de tiempo**: todos los cuartos de hora con precio desde el cuarto de hora actual hasta el último precio conocido, pasando la medianoche. Desde la build 69 la línea de tiempo cubre siempre 48 horas: los cuartos de hora
   sin precio reciben el precio medio de la misma hora. Ahí solo se carga para la casa, nunca para vender.
2. **Inicio**: el SoC actual y la capacidad de batería (medida si es reciente).
3. **Por cuarto de hora** tres opciones, con lo que ocurre entonces:

| Opción | Batería | Límites |
| --- | --- | --- |
| Carga | entra toda la consigna de carga (día/noche); la casa y la pérdida de rendimiento vienen de la red. Menos solo si límite de conexión − consumo + sol es más ajustado (desde la build 63; antes consigna de carga + sol − consumo, por el rendimiento) | hasta el *SoC máximo al cargar*; sin cuarto de carga aparte para menos de un cuarto de cuarto de hora |
| Descarga | sale consigna de descarga + consumo − sol | hasta el *SoC mínimo de descarga* (con *Guardar siempre suficiente para la casa*: hasta el límite inferior de abajo) |
| Espera | sol − consumo entra o sale | entre el *SoC mínimo en espera* y el 100% |

   Costes: compra × precio de compra, vertido × precio de venta; rendimiento √(rendimiento) al cargar y al descargar; por kWh
   descargado el coste de desgaste y la diferencia mínima de ciclo. Sol según la previsión solar, consumo = media del mismo cuarto de hora
   de los últimos 7 días (mediciones propias; si no, el consumo nocturno).
4. **Mejor serie de opciones** sobre toda la línea de tiempo (programación dinámica sobre la energía en la batería, pasos de 0,1 kWh).
   La energía que sobra al final cuenta al precio de compra más bajo, para no cargar para después del final de la línea de tiempo. Si una serie dejara la batería por debajo del mínimo mientras la casa necesita corriente, eso cuenta mucho: el planificador prefiere entonces cargar antes.
5. **Comprobación por ciclo**: descarga solo si venta neta (media) − precio de carga (medio) ≥ diferencia mínima de ciclo
   y se descarga al menos 1 kWh; si no, esa parte pasa a espera y se vuelve a calcular.
6. **Objetivo de carga**: el SoC previsto más alto, limitado al *SoC máximo al cargar*. El ajuste *Objetivo de carga sin descarga* se eliminó en la build 64.
   El precio de la energía en la batería es la media ponderada de lo cargado (desde la build 64).
7. **Cuarto de hora en curso**: mantiene la elección del cálculo anterior.
8. **Planificación tranquila** (desde la build 81): el reparto anterior se vuelve a calcular con el SoC, los precios y las previsiones de ahora. Si el nuevo es mejor en total por menos de *Cambiar la hora de inicio desde*, se queda el anterior. Una batería a punto de vaciarse pesa mucho, así que entonces la planificación sí cambia.
9. **Potencia de carga alcanzada** (desde la build 81): si en la práctica la batería carga más despacio que la consigna de carga, la planificación calcula con la potencia medida. Sale de los últimos 7 días, por separado para el día y la noche, y necesita al menos 3 cuartos de hora de carga. El control sigue pidiendo la potencia ajustada.

**Salida.** `planning_doorlopend` (por cuarto de hora y por ciclo) y, para el control, los gráficos y la app, el formato
conocido por fecha (`stroomprijzen_blokken_dd-mm-jjjj`). Un ciclo que pasa la medianoche aparece en ambos días. El bloque de carga tiene
una lista de cuartos de carga: el control solo carga en esos cuartos de hora y está en espera entre ellos (sin recarga final).
Los bloques de espera nunca se solapan con un cuarto de carga o descarga de otro ciclo.

### Límite inferior tras la descarga

Desde la build 63 cada ciclo con descarga recibe un **límite inferior**: el SoC en el que se detiene la descarga a la red, para que la batería
pueda después cubrir la casa hasta la siguiente carga.

- **Consumo doméstico tras la descarga**: desde el último cuarto de descarga hasta el primer cuarto de hora de la siguiente carga, por cuarto de hora
  consumo × (1 + margen) − sol; cuenta el mayor déficit por el camino (el sol entre medias vuelve a cargar la batería).
- **Interruptor desactivado** (por defecto): límite inferior = el SoC previsto tras la descarga + el consumo extra por el margen. El planificador ya ha
  elegido entonces por kWh entre verter y guardar.
- **Interruptor activado**: límite inferior = *SoC mínimo en espera* + consumo doméstico (con margen) / capacidad, y el planificador también lo tiene en cuenta.
- Nunca por debajo del *SoC mínimo de descarga*.
- En `stroomprijzen_blokken_*`: `ontlaad_blok.ondergrens_soc_pct`, `huis_kwh`, `huis_tot` y por cuarto de descarga `verbruik_kwh`.

### Control cada 15 segundos

Cada 15 segundos la pestaña 2.0 determina el modo (si DESS está desactivado). Orden:

1. **¿Modo manual activo?** Entonces ese modo (ver 1.2).
2. **¿Hay una sesión de aprendizaje de la batería en marcha?** Entonces cargar, descargar o reposo según la sesión (ver [5.1](#51-salud-de-la-batería)).
3. **¿En un bloque de carga, o en recarga final?** Cargar con la potencia de día o de noche, MinSoC = *SoC mínimo de carga*.
4. **¿En un cuarto de descarga?** Descargar (ver [Control de descarga en vivo](#control-de-descarga-en-vivo)).
5. **¿En un bloque de espera?** Espera.
6. Si no: **espera** con *Ningún bloque activo* (o *Sin planificación para <fecha>* si no hay precios).

**Día o noche:** el día va de *Modo día* a *Modo noche*, la noche el resto. Eso determina qué potencia de carga y de descarga rige.

Después se fijan los límites del inversor (ver abajo). La consigna, el MinSoC y los límites solo van al GX (`/Settings/CGwacs/AcPowerSetPoint` y
`/Settings/CGwacs/BatteryLife/MinimumSocLimit`) si **difieren del valor actual en el GX**.

### Cargar y descargar mediante los límites del inversor

RESS controla la potencia de la batería no solo con la consigna de red, sino también con los límites del GX. La carga va
desde la build 40 mediante la **corriente de carga máx. DVCC** (`/Settings/SystemSetup/MaxChargeCurrent`): si DVCC está activo (con un
BMS por bus CAN siempre), el Cerbo ignora *MaxChargePower*.

| Modo | Consigna de red | Corriente de carga máx. DVCC (`MaxChargeCurrent`) | Potencia máx. del inversor (`MaxDischargePower`) |
| --- | --- | --- | --- |
| Carga | el **límite de conexión** (p. ej. 13750 W) | carga día/noche máx. / tensión de batería, redondeado en A (como máximo el techo; solo un valor nuevo a partir de 3 A de diferencia) | techo |
| Descarga | −potencia de descarga, más la potencia solar (ver abajo) | techo | la consigna de red, como máximo el techo |
| Espera / sin bloque | consigna de espera | techo | techo |
| Dynamic ESS activado | (no por RESS) | vuelta al techo una vez | vuelta al techo una vez |

Un techo solo se toma del Cerbo si RESS no escribió ese valor y la última escritura fue hace más
de 60 s.

Al cargar, la red puede suministrar hasta el límite de conexión: la casa recibe lo que necesita y la batería carga exactamente
con la potencia ajustada. En el modo activo aparece entonces por ejemplo `accu max 109A (~5982W), net tot 13750W` (batería máx., red hasta). Si un techo
aún es desconocido, el control funciona como antes de la build 38, solo con la consigna de red. Un límite solo se escribe
cuando cambia, y no el mismo valor otra vez en 60 s (el ajuste está en la memoria flash del Cerbo).

<a id="descarga-con-sol"></a>**Descarga con sol.** Al descargar, el Multi mantiene la red en la consigna de red. Sin
ajuste, el sol asumiría parte del vertido y la batería se quedaría más llena de lo previsto. Por eso en un
cuarto de descarga la potencia solar actual (MPPT más AC-PV, grupo 2.8) se suma **encima** de la potencia de batería prevista:

> consigna de red = −min(límite de conexión, vertido máx. GX, potencia de batería prevista + potencia solar)

La potencia solar se redondea a 250 W y solo se ajusta con 500 W de diferencia (menos escrituras). Una medición solar
de más de 2 minutos no cuenta.

**No descargar la batería en el coche.** Si el coche carga (más de 500 W) y no hay bloque de carga ni de descarga, la consigna de
red sube con la potencia del cargador (redondeada a 250 W, como máximo el límite de conexión).

### Recarga final hasta la CVL

Un SoC del 100% no significa aún que la batería esté realmente llena. Por eso tras un bloque de carga RESS sigue cargando hasta que la tensión de la batería
ha estado **2 minutos** en la tensión de carga (CVL) del JK-BMS (margen 0,05 V), por ejemplo 57,00 V. Condiciones:

- el bloque de carga acaba de terminar, no hay modo manual y el *SoC máximo al cargar* es 100%;
- el JK-BMS da una tensión y CVL recientes (los últimos 2 minutos);
- el *Tiempo de carga máx. al 100% de SoC* es mayor que 0.
- la batería ha alcanzado *Seguir cargando desde SoC* (desde la build 75, 100 % por defecto). Si la planificación termina antes, por ejemplo al 80 %, no hay carga adicional.

La recarga final se detiene cuando la batería está llena, cuando empieza un cuarto de descarga, con un modo manual o tras la duración máxima.
Si la batería aún no está llena, la duración máxima se **alarga 15 minutos** (hasta como mucho 240 min) y se guarda:
así el flow aprende cuánto tiempo necesita tu batería. Cada inicio, fin y ampliación aparece en las notificaciones.
Si *Ajustar duración de carga automáticamente* está desactivado (desde la build 75), tu duración máxima se mantiene y Ajustes > 4 solo muestra el consejo.

### Consumo nocturno

Desde el inicio del modo noche hasta el inicio del modo día, la pestaña 2.0 mide una vez por minuto el consumo doméstico (L1 + L2 + L3, `/Ac/Consumption`).
Los minutos en que carga el coche (y hasta 2 minutos después) no cuentan. Al inicio del modo día se registra la media en kW,
si se han medido al menos 30 minutos; si no, se mantiene el valor anterior. Ajustes > 1 usa este consumo nocturno
para *Cargador máx.*. Puedes ajustarlo tú mismo; a la mañana siguiente se vuelve a medir. Al
guardar, el campo solo sobrescribe una medición más reciente si has cambiado el valor tú mismo.
Si *Ajustar consumo nocturno automáticamente* está desactivado (desde la build 75), el campo ya no cambia solo y el valor medido se muestra debajo.

### SoC máximo al cargar

Si el *SoC máximo al cargar* es inferior al 100%, la carga se detiene en cuanto el SoC alcanza ese valor (espera). En un bloque de carga
previsto solo se vuelve a cargar cuando el SoC baja **un 2% por debajo del máximo** (histéresis). La carga manual se detiene
definitivamente en el máximo. Para el bloque de carga diario sin descarga no hay histéresis: tras el objetivo de carga
la batería se queda en espera hasta el final de los cuartos de hora de carga consecutivos. El siguiente cuarto de carga previsto vuelve a cargar, aunque RESS
lo haya añadido más tarde al mismo bloque de carga (build 79).

### Control de descarga en vivo

Con una capacidad de batería mayor que 0 y un SoC conocido, la descarga se vuelve a repartir desde el final del
bloque de carga (sin bloque de carga: un cuarto de hora antes del primer cuarto de descarga), una vez cada 5 minutos y con cada nuevo cuarto de hora.
El propio SoC se vigila en cada ronda:

> energía disponible (kWh) = capacidad × (SoC en vivo − límite inferior) / 100 − consumo doméstico previsto en los cuartos de descarga restantes

El límite inferior es el del ciclo (ver [Límite inferior tras la descarga](#límite-inferior-tras-la-descarga)), como mínimo el *SoC mínimo de descarga*;
durante la descarga también es el MinSoC en el Victron. Cuando se alcanza el límite inferior, sigue la espera (*ONTLADEN gestopt bij xx%:
rest bewaard voor het huis*, descarga detenida en xx%: el resto se guarda para la casa). Hasta la build 62 incluida, aquí estaba el SoC mínimo de descarga, sin el consumo doméstico.

1. Para cada cuarto de descarga restante: energía máxima = plena potencia de descarga de ese cuarto de hora (día o noche) × 0,25 horas
   (para el cuarto de hora en curso solo la parte que queda).
2. La energía disponible se da primero a los cuartos de hora **más caros**, a plena potencia.
3. El cuarto de hora en el que se acaba la energía recibe el resto: **descargar más despacio** (potencia redondeada a 50 W).
4. Los demás cuartos de hora no reciben nada: **esperar**, y el MinSoC se pone en el SoC actual (no más alto que el
   MinSoC de espera, no más bajo que el MinSoC de descarga), para que el consumo doméstico no vacíe la batería y el GX no recargue de la red.
5. Si hay más energía de la prevista (por ejemplo por el sol tras el bloque de carga), cada cuarto de hora previsto descarga a plena
   potencia. La planificación tiene en cuenta lo que quede: recalcula cada 5 minutos y puede añadir cuartos de hora.

Por debajo de 100 W no se descarga. Al final de cada bloque de carga el SoC se compara con el objetivo; con un 3% o más
por debajo aparece un aviso y este reparto se encarga de que la energía disponible vaya a los cuartos de hora más caros.

### Capacidad efectiva de la batería

La pestaña 2.0 mide la capacidad real: la energía que entra o sale de la batería (potencia × tiempo) dividida por el cambio de SoC.

> medición (kWh) = |energía| / (|diferencia de SoC| / 100), tras cada 5% de diferencia de SoC en el mismo sentido
>
> nuevo valor = 0,7 × valor anterior + 0,3 × medición, limitado al 50–120% de la capacidad ajustada

Una medición es válida 48 horas. Si cambia el sentido o la potencia desaparece más de 60 s, la medición vuelve a empezar.

---

## Seguridad y fail-safes

| Situación | Qué hace RESS |
| --- | --- |
| SoC desconocido, de más de 60 s o **congelado** | no descargar (espera) |
| SoC congelado | el SoC no cambia mientras entra o sale de la batería más de max(1 kWh, 4% de la capacidad). La carga al 99–100% no cuenta (absorción). Aviso *Lectura SoC congelada* |
| Modo carga con consigna negativa, modo descarga con consigna positiva, o una consigna que no es un número | **consigna segura** al GX + aviso |
| Consigna mayor que el límite de conexión | limitada a ± límite de conexión |
| Límite del inversor no válido (no −1 y fuera de 0–30000 W) | no se escribe |
| MinSoC menor que 5, mayor que 100 o no numérico | **MinSoC seguro** |
| Primera instalación sin terminar (desde la build 70) | espera con −50 W, sin carga ni descarga; los botones y las órdenes de la aplicación se rechazan |
| Faltan ajustes mientras DESS está seguro desactivado | consigna segura y MinSoC seguro |
| DESS se activa | consigna a neutra, MinSoC a SoC mínimo DESS |
| Entrada no válida en el panel | no se guarda nada, aviso con todos los errores |

### Interruptor principal RESS

![RESS está apagado](docs/readme/7b-ress-uit.png)

Desde la build 69, arriba en la pestaña *0. Toegang* está el grupo **0.0 HOOFDSCHAKELAAR RESS**, con *RESS AAN* (encendido) y *RESS UIT* (apagado). El estado se conserva tras un reinicio (`ress_hoofdschakelaar.json`).

- **Apagado**: RESS ya no controla, planifica ni descarga nada. La consigna de red, el MinSoC, la potencia de carga y del inversor y la corriente de carga DVCC vuelven una vez a su valor normal. RESS los vuelve a leer y lo intenta
  de nuevo cada 15 segundos hasta que son correctos. Después ya no escribe nada, así que puedes cambiarlos tú mismo en el Cerbo. Si Dynamic ESS está activado, RESS deja todo como está.
- **Victron** controla entonces la batería por sí mismo (autoconsumo hasta el *SoC mínimo DESS*, o Dynamic ESS). La carga inteligente y una sesión de aprendizaje en marcha se detienen, y el temporizador de la app no se inicia. Un coche que ya carga con el temporizador se detiene a la hora fijada.
- **Las estadísticas** siguen midiendo. Todas las páginas muestran *RESS está apagado*, con el estado real de Dynamic ESS y las cifras de hoy; la app recibe el mismo estado.
- **Encendido**: RESS obtiene los precios, vuelve a planificar y controla de nuevo tras unos 20 segundos. Vuelve la elección de Dynamic ESS de antes del apagado.
- Solo se puede encender y apagar en Node-RED, no en el panel ni en la app. Si el archivo está dañado, RESS se queda apagado por seguridad, con un aviso.
- Si quieres parar Node-RED o eliminar los flows, apaga primero RESS y espera a *losgelaten* (liberado). Volver a la build 68 o anterior enciende RESS de nuevo, porque esas builds no conocen el interruptor.

---

## Carpetas, pestañas e importación

### Carpetas

| Carpeta | Contenido |
| --- | --- |
| `flows/aangepast/` | Las pestañas sueltas actuales 0. Toegang, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0 y 9.0. Aquí los grupos conservan su posición antigua; `tools/indeling.py` los acerca en el archivo de importación. |
| `handleiding/` | Los textos de la guía en cinco idiomas, la estructura y el panel. `python3 tools/handleiding.py` los pone en la pestaña 5.0 y los comprueba. |
| `demo/` | La demo del panel en un solo archivo HTML. Creada con `node bouw.mjs` en `tools/demo/` (antes, una vez, `npm install`). |
| [`INSTALL.md`](INSTALL.es.md) | Instrucciones para instalar, actualizar y eliminar, en cinco idiomas (`INSTALL.md` está en inglés, además `.nl`, `.de`, `.fr` y `.es`). Se comprueban con `python3 tools/installatie.py`. |
| `cerbo/` | El módulo de acceso para Node-RED en el Cerbo (no importar: el panel lo instala, o lo copias tú mismo; ver [INSTALL.es.md](INSTALL.es.md#6-módulo-de-acceso-inicio-de-sesión-opcional)). |
| `flows/RESS-Node_Red-Dashboard_…_buildN_AAAA-MM-DD_HHMM.json` | Todas las pestañas en un único archivo de importación, con número de build, fecha y hora de la build (hora de los Países Bajos). Creado con `python3 tools/alle-flows.py`. |
| `docs/readme/` | Las imágenes de este README. |
| `vendor/` | Código fuente de `@victronenergy/node-red-contrib-victron` y `victron-vrm-api`, comprimido (`.tgz`), solo como referencia. |

### Pestañas

Los nombres de las pestañas en Node-RED están en neerlandés.

| Pestaña | Finalidad |
| --- | --- |
| 0. Toegang | Interruptor principal RESS e interruptores del acceso (cuentas, PIN, Authenticator, invitados), acceso de emergencia |
| 1.0 DESS-RESS Zonnetijden en Verkoopprijs | Cambio DESS/RESS, modo manual central, horas de sol, planificación de venta a VRM, lectura del DESS Mode |
| 2.0 Prijzen, Blokken & Victron Uitsturing | Precios de EnergyZero, cálculo de bloques, cada 15 s consigna, MinSoC y límites al GX, medición de capacidad, medición del consumo nocturno (2.7) y de la potencia solar (2.8), archivo de ajustes |
| 3.0 Dashboard Statistieken | Página Estadísticas: obtener y mostrar estadísticas de VRM, potencia de red en vivo |
| 4.0 Dashboard 2.0 | Páginas Gestión de energía, RESS y Ajustes (con la columna 5. Acceso), sesión en el menú lateral |
| 5.0 Dashboard Taal & Vertaling | Elección de idioma NL/EN/DE/FR/ES, la línea de build en el menú lateral, la navegación con las flechas, la primera instalación, el ajuste rápido, las copias de seguridad y la importación |
| 6.0 App-koppeling (MQTT) | Conexión con la app RESS mediante `robosoft/ress/*` |
| 7.0 Dashboard Laadpaal | Página Cargador VE, carga inteligente y el temporizador (`robosoft/evtimer/*`) |
| 8.0 Dashboard JK-BMS | Página JK-BMS |
| 9.0 Accugezondheid | Página Salud de la batería: medición continua y sesión de aprendizaje |

### Importación

Sigue [INSTALL.es.md](INSTALL.es.md): [primera instalación](INSTALL.es.md#2-primera-instalación), [actualizar un panel existente](INSTALL.es.md#4-actualizar-un-panel-ress-existente)
o [junto a flows propios](INSTALL.es.md#5-junto-a-flows-propios-o-un-panel-propio). En resumen:

- Importa el `flows/RESS-Node_Red-Dashboard_…_buildN_….json` más reciente de una vez, después de borrar las pestañas y los nodos de configuración antiguos. Así los nodos de enlace entre las pestañas quedan intactos.
- No elijas nunca *Import copy*: cada nodo recibe entonces otro identificador.
- Si aun así importas archivos sueltos de `flows/aangepast/`, hazlo en el orden 2.0, 1.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 3.0, 0. Toegang y comprueba los nodos de enlace "Naar Flow …".

### Conexión con la app (6.0)

- **A la app (retained, con un cambio y al menos cada 5 minutos):** `robosoft/ress/status`, `schema`, `analyse`, `meldingen` e `instellingen`.
- **Desde la app:** `robosoft/ress/cmd`. Las órdenes pasan por los mismos nodos de enlace que los botones del panel.
- **Los ajustes desde la app** pasan por una copia de las funciones de formulario de 4.0, con las mismas comprobaciones; el resultado va a `robosoft/ress/antwoord`.
  Desde la build 44 también se pueden ajustar desde la app `nachtverbruikKw` y `standaardDuur` (modo manual).
- **Dispositivos (build 64):** `robosoft/ress/status` contiene `apparaten`, la misma lista que en Modo Activo (`id`, `soort`, `naam`, `stand`, `vermogenW`, `tekst`, `sub`). `laadDoelZonderOntladen` ya no está en los ajustes; una app más antigua que lo envíe se ignora. Mostrarlo en la app requiere una actualización de la app.
- **Build 77:** `robosoft/ress/status` contiene `build`, el número de la build de RESS en marcha. `minBlok`, `maxOntlaadKwartieren` y `maxLaadKwartieren` ya no están en los ajustes; una app que los envíe se ignora. `accugezondheid` contiene `omvormers`, el rendimiento por mes.
- **Planificación:** por cuarto de hora `kwh` = energía prevista en el lado de la red (desde la build 54), `soc` = SoC objetivo, `gemeten` (medido) y `prognose` (previsión) para la línea de la batería.
- **Sol en el plan (build 65):** cada cuarto de hora tiene también `zon` = producción solar prevista en kWh; `null` si no hay previsión para ese cuarto de hora.
- **Nuevo en la build 68**, para las versiones de la app que lo muestren: `robosoft/ress/laden` (carga inteligente, con órdenes), `statistieken/history` (cualquier día a petición), `statistieken/verwachting` (previsión),
  `zonAccu` en el esquema, `accugezondheid` (con órdenes) y `verversen` (con órdenes). Cada orden recibe una respuesta con el motivo si algo no es posible. Todos los mensajes están en
  [`docs/app-koppeling.md`](docs/app-koppeling.md) (en neerlandés).
- **Nuevo en la build 69:** `status` contiene el interruptor principal, la última medición, el estado real de Dynamic ESS y la sesión de aprendizaje; `schema` contiene `voorlopig` (después del último precio conocido). La app comunica la página abierta en `robosoft/ress/app/open`;
  el ritmo sigue [6.7 Actualización](#67-actualización). `robosoft/ress/verversen` ha desaparecido. Si RESS está apagado o hay una sesión de aprendizaje, una orden recibe la respuesta `uit` o `leersessie`.
- **Nuevo en la build 73:** `statistieken/kosten` (importes), las copias de seguridad y la tarjeta SD por `installatie/cmd` (crear, lista, restaurar, copiar, borrar, retirar) y `sdKaart` en `status`. RESS ejecuta ahora él mismo `robosoft/evtimer/set`; los temas y los campos no cambian.
  También con `module` y `bewaar` la app debe enviar el nombre y el PIN de un Administrador, salvo mientras aún no haya ningún Administrador.
- **Nuevo en la build 74:** `prijzen` en `status` (qué falta y por qué), `volLaden` en los ajustes con la orden `volladen`, `ev` y `laadpaal` en `statistieken/verwachting`, y el registro mediante `installatie/cmd` (`logDagen`, `logDag`).
- **Nuevo en la build 75:** las órdenes `formules` y `herstel`, `formulesVanaf`, `herstel` y los interruptores en los ajustes, `redenen` y `doorladen` en el cargador, `autoLaden` por cuarto de hora en la planificación, y el gráfico de carga mediante `statistieken/laden`. Véase [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nuevo en la build 76:** `accounts/herstel` (PIN olvidado y primer inicio de sesión), `vergeten` en `accounts/lijst`, `instellen` al iniciar sesión, tres órdenes nuevas para cuentas y `laag` en la planificación de la carga inteligente. Ver [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nuevo en la build 78:** `versie` in `status` (Pre-release 1.0.0), `robosoft/ress/apparaten` (dispositivos externos, en la app solo para un Administrador), el nivel de batería y los datos del coche en `robosoft/ress/laden` con cuatro órdenes, `zonMaxKwh` y `zonnebonusMax`, `planMorgen` en la previsión y la previsión de almacenamiento en `sdKaart`. Consulta [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nuevo en la build 80:** `robosoft/ress/waarschuwingen` (la batería no sigue la planificación, con inicio y fin) y `robosoft/ress/verloop` (un día previsto junto a lo real, a petición). Véase [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nuevo en la build 81:** `wisselVoordeel` en los ajustes y `laadvermogen` en `robosoft/ress/status`. Véase [docs/app-koppeling.md](docs/app-koppeling.md).
- **Gestión de cuentas (build 53):** `robosoft/ress/accounts/lijst`, `opdracht`, `antwoord` y `robosoft/ress/toegang/gast`, ver [7.5](#75-cuentas-desde-la-app).
- La pestaña se construye con `tools/app-koppeling/bouw.py`. Si cambias una función de formulario en 4.0, ejecuta
  `python3 tools/app-koppeling/bouw.py` y después `python3 tools/alle-flows.py`.

### No en este repositorio

El token VRM, el archivo de ajustes `ess_dashboard_instellingen.json` y el archivo de acceso `ress-toegang.json` del Cerbo (contienen datos sensibles).

## Licencia

RESS está disponible bajo la [licencia MIT](LICENSE). Lo usas bajo tu propia responsabilidad: RESS controla tus inversores y se ofrece sin ninguna garantía. Para el software de terceros de este repositorio, consulta [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). RESS no es un producto de Victron Energy.
