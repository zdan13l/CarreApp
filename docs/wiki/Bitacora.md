# Bitácora de desarrollo

Registro cronológico de lo que se hizo, por bloque. Los más recientes arriba.

## 2027-01-02 — La maleta: «Los osos» y nombres nuevos

- Familia nueva de hitos para reírse, «Los osos», con sello mordido: «Casi casi» (perder un cruce), «Salados» (tres seguidos), «El sótano» (los tres últimos), «Afónicos», «En blanco» y «Troncos» (el que más barras, preguntas o minijuegos perdió), «Trapeados» (3 a 0), «Cinco minuticos» (llegar tarde) y «Cuarto, qué rabia» (quedar de cuarto).
- «Doble U» en «Tu pasaporte», para quien estudia doble programa.
- Cinco hitos de base: «Exprés» (en «Tu rol»), y en «Los osos» «Se quedaron a vivir», «Despierten», «Intensos» y «Llamen al VAR».
- «Ancestro» en «El viaje», cuando la persona deja de ser inductora.
- «El chaleco» → «Chalequito», «El saco» → «Saco», «Viajero frecuente» → «Viejito». Sale «Capitán». Ahora son 53.
- Migración 0083 (aplicada el 2027-01-02): sin ella solo se ganan «Casi casi», «Salados», «Cuarto, qué rabia», «Ancestro» y «Doble U» de los nuevos.

## El sobre champaña de las cartas generales (2027-01-02)

La carta de los coordis a sus inductores y la del inductor representante a los coordis van en un sobre champaña con filo dorado, marco y corona de laurel alrededor del sello (la opción D de cuatro propuestas), por llegar y escrita, en la app y en el PDF. Los demás sobres no cambian. Sin SQL.

## La hoja de tu comité sin el lema (2027-01-02)

Debajo del logo queda solo el nombre del comité: se quitó el lema pequeño («La copa de Dionisio»), en la app y en el PDF.

## «De inducción» en el índice y los títulos (2027-01-02)

El índice y los títulos dicen «Portada de inducción», «Cierre de inducción», «Coordis de inducción» y «¿Retirar a … de inducción?». Las frases corridas siguen igual.

## La portada de la inducción no se desplaza (2027-01-02)

En algunos teléfonos (por ejemplo 360 × 740) la portada se podía desplazar. Ahora la hoja se reparte el alto: la medalla toma lo que dejan las letras y se achica en los teléfonos bajos. Probado de 320 × 568 a 430 × 932.

## El lacre de la carta general (2027-01-02)

La carta de los coordis a sus inductores y la del inductor representante a los coordis se sellan con el logo de la temática (en Mitologías, la medalla; en otra temática, el emblema general sobre el lacre dorado), en la app y en el PDF. Sin SQL.

## La hoja de tu comité: nombres completos, sin foto y el coordi (2027-01-02)
- Los nombres largos ya no se cortan. Quien no tiene foto sale con el cuadro del color de su carrera (como en la hoja de generación). El coordi va en negro y oro, como su pase. Igual en el PDF. En un teléfono pequeño el sello y las fotos se achican. Sin migración. En el PDF tampoco se recortan ya los nombres de la hoja de generación ni del pase dorado. En el pase de tu grupo o base, quien no tiene foto también sale con el color de su carrera y los nombres van completos.

## Las cinco subtemáticas con su banda (2027-01-02)
- Nórdica, mexicana, china y egipcia pasan a tener una banda como la griega (azul de lado a lado, dibujo en oro, misma altura): runas, pirámides con sol, monedas de la suerte y jeroglíficos. Igual en el PDF. Sin migración.

## El pase de piloto del coordi (2027-01-02)
- La hoja «Tu Carrera» del coordi deja el sello de «Carrera coordinada» y pasa a ser un pase como los dorados, en negro y oro: «Comandante de vuelo», solo su foto cortada en diagonal, sus cuatro barras de capitán, PUJ → la inducción y los datos del vuelo. Igual en el PDF. Sin migración.
- Se corrigió la banda de las hojas griegas: en la pantalla salía negra porque usaba un color que solo existía en el PDF. Ahora es azul en los dos.

## Medallas del cierre y la greca de Grecia (2027-01-02)
- Base: hexágono de esmalte azul con su bandera y cinta recta.
- Coordi: la estrella de una gran cruz, plata detrás de oro, con aro blanco que dice «Coordinaste» (cada letra puesta una por una, por el iPhone).
- Primer puesto: la misma medalla dorada y del mismo tamaño que las demás, con el centro rubí y «Campeones». La versión grande con laurel se descartó: se buscaba otro color, no otro tamaño.
- Las hojas de la mitología griega cambian la tira fina por una banda azul de lado a lado con la greca dorada, arriba y abajo. Igual en el PDF. Sin migración.

## El PDF del pasaporte se ve como la app, y los fallos del cierre (2027-01-02)
- Todas las hojas de papel llevan el grano, la banda dorada y la marca de agua de la pantalla. Se rehicieron la Cruz, «Quiénes son», las insignias, el pase dorado, las páginas de sellos, las cartas (sobre abierto al empezar; una sin escribir es un sobre cerrado de hoja completa) y la última hoja.
- En el PDF el podio muestra todos los grupos empatados y los nombres largos de base o grupo se parten en vez de salirse.
- En pantalla: la base con muchas rondas y empate cabe sin desplazarse (las rondas en una línea y «N grupos» que abre la lista), quien corrió sin grupo recibe el sello de la inducción en vez de una medalla con «?», y los nombres del podio ya no se cortan a mitad de palabra.
- El PDF pesa cerca de 9 MB (unas 33 hojas). Sin migración.
- El corredor ya no tiene recorrido ni lista de rivales, ni en pantalla ni en el PDF: esperando resultados ve la medalla con «?», el nombre de su grupo y la placa; con resultados, la medalla del puesto y dos contadores grandes de ganados y perdidos.
- La hoja de cierre del PDF se arma por bloques entre el título y la firma: la medalla toma el espacio que dejan los demás, así que no quedan franjas vacías. La placa de espera es más grande.
- Pendiente del informe de pruebas: los sellos de un ensayo terminado y deshabilitado quedan en el pasaporte (pide migración; «Reiniciar» no los deja).

## El cierre de la inducción: recorrido y sello (2027-01-02)
- La hoja de cierre muestra la medalla del puesto y «Tu recorrido»: las bases en filas de cuatro, cada una marcada como ganada o perdida (hasta doce con su nombre). Con los resultados por anunciar sale el mismo recorrido, numerado y sin decir quién ganó, a partir de los sellos del corredor.
- «Lo importante es servirle a los neos» pasó de un recuadro a un sello redondo junto a la firma. Se quitó la frase «Más que el puesto, queda cómo los recibiste».
- Bases y coordi no tienen recorrido: ven el podio (y la medalla con «?» mientras no se anuncia). El PDF dibuja lo mismo. Sin migración.

## La foto del grupo, sin franjas (2027-01-02)

- En la hoja «Tu grupo» (o tu base) el marco ya no es siempre cuadrado: toma la forma de la foto, así que se ve completa y sin las franjas borrosas que aparecían a los lados o arriba y abajo. El PDF hace lo mismo.

## Al Chalecómite le firma toda la generación (2027-01-02)

- Lo que los neoinductores le escriben a cada persona del Chalecómite ya no lo firma una persona: lo firma toda su generación (en 2710, Minichips), en cada inducción con la generación que entró en ese semestre. En el panel no se elige autor.
- **La migración 0082** hace que la base ponga esa firma siempre y firme así lo que ya estaba escrito.

## Coordis e inductores, en una sola caja (2027-01-02)

- La explicación del paso «Pasaporte» ya no dice quién le escribe a quién: cuenta que son pequeños mensajes que guardan lo mucho que se hizo en la inducción. La caja «Toda la inducción» va sin símbolo.
- En el paso «Pasaporte», la carta de los coordis a sus inductores y la respuesta del inductor representante van juntas, en una caja partida en dos, como las de comités y grupos de carrera.
- Los coordis ya no ven en su pasaporte la carta que ellos escriben: en su lugar les llega la de los inductores. **La migración 0081** hace que la base tampoco se la entregue.

## La carta de los inductores a los coordis (2027-01-02)

- En el paso «Pasaporte» hay un apartado nuevo, «Para los coordis»: una persona que no es coordi escribe en nombre de los inductores del semestre. La reciben los coordis de esa inducción, justo después de la carta general, con el saludo «Coordis».
- **Necesita la migración 0080.** Sin ella el resto sigue igual y guardar esa carta avisa que falta aplicarla.

## El saludo de las cartas al comité y a la carrera (2027-01-02)

- Las cartas de un coordi a su comité o a su grupo de carrera saludan ahora al comité o a la carrera («Para Conzumo», «Para Sistemas»), en el sobre y dentro. Las que van a una persona (al coordi, de los neoinductores, a tu yo del futuro) siguen con el apodo, y la de todos los coordis no cambió. No necesita SQL.

## El símbolo de los lacres, centrado (2027-01-02)

- En el lacre del sobre y en el del final de la carta, el símbolo de la subtemática quedaba unos píxeles por debajo del centro (heredaba un margen de otra hoja). Ahora va centrado en todas las carreras. El dibujo es el de siempre: se probó uno simplificado para Industrial y se quitó porque el coordi quiere el actual. No necesita SQL.

## Negrilla, cursiva, subrayado y texto justificado en las cartas (2027-01-02)

- Al escribir las palabras del paso «Pasaporte» y la carta a tu yo del futuro hay tres botones unidos en una sola cápsula (negrilla, cursiva, subrayado; también Ctrl+B, I, U) y el formato se ve mientras se escribe. Pegar trae solo el texto.
- Las cartas se leen justificadas y sin partir palabras, en pantalla y en el PDF.
- Arreglo: el botón activado antes de escribir se ve encendido también con el dedo o el ratón encima (en la carta del futuro se veía apagado) y no se pierde al tocar la hoja para empezar a escribir.
- Se guarda como texto con marcas (`[b]`, `[i]`, `[u]`), así que lo ya escrito se ve igual. Las marcas cuentan dentro de los 3000 caracteres. No necesita SQL.

## La carta a tu yo del futuro va por correo aéreo (2027-01-02)

- En «Próxima parada» la parte de arriba del pase queda igual y abajo hay un sobre de correo aéreo: abierto con la hoja en blanco cuando no se ha escrito, y cerrado con el lacre de la inicial y «No abrir hasta la …» cuando ya está sellada. El texto sin escribir va en dos líneas y el de la sellada ya solo dice cuándo se selló.
- Escribir y leer la carta es sobre papel crema con borde de franjas, la fecha, la estampilla del escudo dorado, renglones y la firma; al abrirse lleva el lacre partido. Las cartas de los coordis y de los comités no cambian.
- El PDF imprime lo mismo. No necesita SQL.

## El recorte de los Champiñones (2027-01-02)

- El coordi mandó el sello ya recortado, con fondo transparente, y reemplaza al recorte hecho aquí. Solo cambia la imagen.

## Logos de Textiles y de los OG's (2027-01-02)

- Los dos que faltaban. El de OG's es el de la generación «toño»: sale con ese nombre o si se renombra a «OG's». Con esto todas las generaciones tienen su logo completo. No necesita SQL.

## Logos de Funados, Fantasmitas, Champiñones y Peluches (2027-01-02)

- Los cuatro logos que mandó el coordi reemplazan los sellos anteriores, completos y recortados a su forma (hexágono, estrella, triángulo y sello de Peluches). En la hoja de la generación y en el PDF van dentro de un círculo; la franja toma el color de cada logo. No necesita SQL.

## Los logos nuevos en Generaciones y Sellos (2027-01-01)

- Los Minichips tenían un sello guardado en el taller (festón café con la galleta), que tapa al logo en todas partes; las pantallas no lo decían. Ahora el editor avisa y «Volver al de siempre» trae el logo.
- El editor de una generación con logo y sin sello guardado mostraba un sello genérico con la inicial: ahora muestra el logo, y no deja guardar hasta que se elija algo.
- En las tarjetas del coordinador el logo va más grande, sin el círculo detrás, y la línea de color sale del logo.

## El logo definitivo de las Barbies (2027-01-01)

- El logo que mandó el coordi (la silueta de la cola de caballo, rosado) reemplaza el sello anterior de las Barbies, igual que el de los Minichips: completo, recortado a su forma, en la hoja de la generación (con el disco en forma de cápsula), al abrirlo, en el PDF y en el coordinador. No necesita SQL.

## El logo de los Minichips (2027-01-01)

- Los Minichips ya tienen sello: el logo que mandó el coordi, completo (la galleta con corona, el nombre y el 2710), recortado a su óvalo y en sus colores. Se ve en la hoja de la generación (el disco es un óvalo para que salga grande), al abrirlo, en el PDF y en Generaciones y Sellos.
- No necesita SQL. Si en el taller se guarda otro sello para esa generación, ese manda; «Volver al de siempre» trae de nuevo el logo.

## Las medallas llenan la hoja de las insignias (2027-01-01)

- Quedaba un hueco entre las placas y la tarjeta de la Cruz. Ahora las medallas crecen con el alto libre de cada teléfono, hasta donde deja el ancho de su columna (antes tenían una altura fija). En un iPhone de 393 px el hueco se cierra y las medallas pasan de unos 180 a 250 px de alto.
- En teléfonos muy altos y angostos, donde las medallas topan con el ancho, lo que sobra se reparte arriba y abajo.
- Entre las placas y la Cruz asomada queda un respiro (unos 14 a 19 px), para que no se toquen.

## El sello de la generación, en grande (2027-01-01)

- En la hoja de tu generación el sello pasa de 88 a 120 px (104 cada uno si son dos), en pantalla y en el PDF. En un teléfono de 375×812 nueve personas siguen cabiendo sin desplazar.
- Debajo de las fotos, entre dos líneas doradas, dice cuántas personas son («Somos 9 peluches»; con dos generaciones, «Somos 9»). Se eligió entre cuatro sitios.

## Las placas de las insignias, del mismo tamaño (2027-01-01)

- Con doble carrera, las dos placas doradas miden lo mismo: la que tiene el nombre más largo manda. En pantalla y en el PDF.
- La hoja de las insignias ya no dice «Pontificia Universidad Javeriana» arriba.

## El cuadro de la Cruz, con la Cruz asomada (2027-01-01)

- En la hoja de las insignias, la tarjeta de «Cruz San Pedro Claver» pasa a ser azul sólida, con la Cruz grande asomada por encima, la cinta amarilla, blanca y celeste en el borde de abajo y el botón «Conocer su historia». Se eligió entre cuatro propuestas. El PDF la dibuja igual.
- La tarjeta se sale del brillo que llevan los botones (`:not(.cruz-card)`): lo tapaba y el azul se veía apagado. En teléfonos bajos las medallas se achican un poco para que todo quepa sin desplazar.

## La maleta con sellos de tinta y los 38 hitos (2027-01-01)

- La maleta es de cuero claro con un sello de tinta por cada hito ganado (la propuesta C), con un dibujo propio para cada uno; los de coordi son medallas doradas con el logo de su comité. Ya no hay etiqueta con «el próximo».
- Quedaron 38 hitos: salen nueve que casi nadie iba a sentir como logro (y «Pionero») y entran los ganadores de barras, preguntas y minijuegos (se pueden repetir), «Barrida», «Remontada», «Puntuales», «Juez impecable», «Casa llena», «Reencuentro» y un «Coordi de…» por comité.
- Migración 0079: lo que solo la base de datos puede saber se anota al finalizar la Carrera.

## La franja gris en modo oscuro (2027-01-01)

- En «Mi perfil», los títulos que despliegan («Mi usuario», «Contraseña») se veían como subrayados en oscuro: les caía encima el brillo de los botones dorados.
- La misma causa estaba en las filas de equipos (Top y Resultados), la lista del Radar, los sellos que se tocan, «Limpiar filtros», A−/A+ de las cartas y dos botones del panel. Quedaron sin brillo y hay una prueba que lo vigila.

## Mi perfil sin la carrera (2027-01-01)

- En la tarjeta de arriba de «Mi perfil» quedan la foto, el nombre y el usuario; la carrera ya no se muestra.

## La portada de la inducción dice solo el rol (2027-01-01)

- Debajo de la temática va «Corredor», «Base» o «Coordinador», sin la carrera, en la pantalla y en el PDF.
- En un teléfono bajo el número quedaba cortado y el rol no se veía: ahora la medalla se ajusta al alto de la hoja.

## La foto del pase dorado es cuadrada (2027-01-01)

- Las fotos de grupos y bases son cuadradas y en el marco apaisado quedaban pequeñas, con los lados borrosos. Ahora el marco es cuadrado, en la pantalla y en el PDF.
- Para hacerle sitio, esa hoja ya no lleva las dos líneas de lectura mecánica del pie y las fotos de los pasajeros son un poco menores.
- Sin números de asiento (01, 02, 03) ni el aviso de que vas solo: el código de barras se ve en todos los teléfonos.

## El índice del pasaporte cabe en la pantalla (2027-01-01)

- Un título largo ensanchaba todo el capítulo y los números de página quedaban fuera. Ahora las filas no pasan del ancho del teléfono y el título largo baja a una segunda línea.

## Los sobres dicen de dónde vienen (2027-01-01)

- Carta de un comité: cinta del color del comité y su logo en el lacre (dorado para quien lo coordina). Arriba, solo el nombre del comité.
- Carta de la carrera: marco dorado y lacre del color del grupo con el símbolo de la subtemática de esa carrera en la inducción. Arriba, solo el nombre del grupo.
- La carta de todos los coordis y las cartas a uno mismo no cambian. El sello del final de la carta abierta va igual que el del sobre.

## La carta de quien coordina tu carrera, con su nombre (2027-01-01)

- A nadie le aparecía la carta de su carrera: no había ninguna escrita y, a diferencia de las demás, esa no tenía sobre en espera.
- Quien coordina una carrera es quien estudia ahí y coordina un comité distinto del Chalecómite. Quien solo coordina el Chalecómite le escribe solo a su comité.
- El sobre espera desde ya y dice «Carta de Sara» (el nombre sale de la base de datos: migración 0078, aplicada el 2027-01-01).
- Con el mapa completo de cartas: el Chalecómite ya no escribe a los neoinductores; ellos le escriben a cada persona del comité y solo esa persona la lee. Quien coordina un comité no recibe un sobre de sí mismo. La carta a un comité la lee solo su gente. Todo entra en la misma 0078.
- Comprobado con la estructura real de la 2710 en una base local (una carta en cada casilla): ninguna entrega equivocada.

## El sello de coordi es una medalla dorada (2027-01-01)

- En «Tus comités», el sello de quien coordinó era el mismo de tinta en un dorado oscuro plano y sobre el papel se veía café.
- Ahora es una medalla: roseta dorada, centro crema, letras doradas oscuras y una corona. Carrera y Clausura usan centro redondo para que no se salgan las esquinas. Igual en el PDF.
- Se eligió entre tres propuestas (lámina de oro, negro y oro, roseta con corona): quedó la roseta.

## Sellos de generación centrados (2027-01-01)

- Los sellos que edita el coordinador se dibujaban en la parte de arriba de su caja (las siluetas dejan sitio abajo para el nombre de un sello de base) y quedaban altos en todas partes; los de arco y escudo de la app quedaban bajos.
- En teléfonos bajos se encogía el dibujo pero no su caja, y el sello quedaba corrido arriba y a la izquierda.
- Ahora los cinco quedan en el centro del círculo, en pantalla y en el PDF. La corrección vale para todos los sellos de una silueta, no solo los de generación.
- De paso, en el PDF dos dibujos de una misma hoja compartían identificadores: con doble generación el segundo sello salía con el dibujo del primero (y lo mismo podía pasar con las dos medallas).

## Generación: quien no tiene foto, con el color de su carrera (2027-01-01)

- En vez de un cuadro gris con las iniciales: una tarjeta del color del grupo de carrera, con su dibujo tenue y las iniciales en relieve. Si la carrera no es de ningún grupo, usa el color de la generación.
- Igual al tocar a la persona y en el PDF. Las demás hojas (comité, grupo, base) no cambian.

## Insignias: dobles carreras y nombres largos (2027-01-01)

- Una carrera principal sin dibujo propio (Microbiología) sacaba la placa vieja, gigante y rotulada «Ingeniería». Ahora sale la medalla genérica con su nombre, igual que como segunda carrera.
- El nombre bajo la medalla se ajusta a su placa: ya no se parten palabras. Un nombre muy largo va más pequeño en la placa, grabado en la medalla solo con sus primeras palabras, y en el PDF la placa crece en vez de cortarlo.

## El documento de quien no tiene foto (2027-01-01)

- En vez de las iniciales sobre un color plano: la foto del campus teñida con el color del grupo, y las mismas iniciales en relieve dentro de dos aros. El PDF sale igual. Las iniciales se achican en teléfonos bajos.
- Sin conexión, si la foto del campus no alcanzó a cargar, queda el color del grupo con las iniciales.

## Las insignias, en una sola hoja (2027-01-01)

- Las medallas de la persona cuelgan juntas de una barra dorada, cada una con su placa de carrera. Las medallas ya no llevan explicación.
- Abajo, una tarjeta azul abre la ventana con la Cruz San Pedro Claver y su historia, con el texto del coordinador tal cual. En el PDF la historia va en la hoja siguiente.
- «Diseño Industrial» ya no recibe la medalla de ingeniería industrial: le toca la genérica.
- Se quitó «Editar texto» de Insignias. La columna `badges.passport_text` (0073) queda en la base sin uso; no hay migración nueva.

## El documento sin carreras (2027-01-01)

- La hoja del documento ya no escribe las carreras (para eso están las hojas de insignias). El nombre del grupo va sobre el borde entre la foto y el papel, sin gastar espacio; las cuatro cifras quedan sin rayas entre ellas y el logo del grupo va centrado detrás. El PDF igual, con la foto un poco más alta.

## El documento no aprieta los datos (2027-01-01)

- En teléfonos pequeños los datos ya no se comprimen y el código de barras sale siempre: las cifras van de a dos. Lo que cede es la foto, que queda más baja (recortada sobre todo por los hombros, sin franjas a los lados); donde cabe, sigue siendo el cuadrado completo.

## La foto del documento, cuadrada (2027-01-01)

- La foto del documento de identidad es ahora un cuadrado completo, como las fotos que se suben; antes los teléfonos bajitos la aplastaban a un rectángulo con franjas. En esas hojas los datos se cierran (las cuatro cifras en una fila, sin código de barras) para que quepa.
- El logo de la carrera queda entero entre la foto y las líneas de lectura; antes la foto le tapaba la parte de arriba. El PDF hace lo mismo.

## La ventana de tu canción (2027-01-01)

- Al tocar el disco de la barra del pasaporte se abre un «Pase de escucha»: carátula, título, artista, el avance de los 30 segundos, pausar o reproducir, y en el talón «Escuchar en Apple Music» para oírla completa (abre fuera de la app y pausa la muestra). Antes el disco pausaba directamente. Se eligió entre tres bocetos. Se quitó el aviso que bajaba de la barra al sonar o pausar: queda solo la ventana.

## La pestaña del pasaporte fija y el perfil plegado (2027-01-01)

- La pestaña «Pasaporte» ya no se desliza: la portada toma el alto que queda en el teléfono (en los bajitos se quitan primero las líneas de lectura). Solo un teléfono acostado desliza.
- En «Mi perfil», «Mi usuario» y «Contraseña» empiezan plegadas y se abren al tocar su encabezado, una a la vez.

## La lista de hitos, en una ventana (2027-01-01)

- Las tres hojas con todos los hitos salen del pasaporte (y del PDF). La maleta se queda, y «Ver los 36 hitos» abre una ventana con tres pestañas: ganados, en camino (el más cercano primero) y por ganar, cada uno con cómo se gana y su avance. Se eligió entre tres bocetos.

## Los hitos, en una maleta (2027-01-01)

- La hoja de hitos pasa a ser una maleta: lo ganado son stickers pegados en ella (ocho por maleta, los más antiguos primero) y una etiqueta muestra el que está más cerca. Después vienen tres hojas con todos los hitos. Se eligió entre tres propuestas.
- De 12 hitos se pasa a 36, seis por familia (el viaje, el rol, los comités, el pasaporte, la Carrera y los recuerdos). Siguen saliendo solos de lo que el pasaporte ya lee, sin migración. Igual en el PDF.
- La maleta se dibujó mejor: cuero azul con correas café, hebillas y esquineras doradas, una placa con las iniciales y una etiqueta «PUJ» en la manija.

## Los hitos (2027-01-01)

- Una hoja nueva, «Tus hitos», después de los comités: doce parches en cuatro familias (el viaje, el rol, las colecciones y los logros). Los ganados van en color y los que faltan quedan en línea punteada, con cuánto llevan; al tocar uno se ve qué significa o cómo se gana.
- Salen solos de lo que el pasaporte ya lee (inducciones, sellos, comités, resultados anunciados y cartas abiertas): nadie los entrega a mano y no hace falta migración. Igual en el PDF.

## El documento, con la foto de protagonista (2027-01-01)

- La hoja del documento de identidad pasa a ser como una credencial: la foto ocupa media hoja, entera, con el apodo grande y el nombre encima; debajo la carrera, cuatro cifras (ingresó, generación, inducciones, edad), el código de barras, el @ y el número.
- La carrera ya no sale dos veces. En un teléfono bajo la foto se angosta sin cortar la cabeza y desaparece el código de barras. Igual en el PDF. Se eligió entre tres propuestas. Sin migración.

## La insignia, como un diploma (2027-01-01)

- La hoja de la insignia de carrera pasa a ser un diploma: doble marco dorado con esquinas, la Universidad y la carrera arriba, la medalla, «Insignia de» con el primer nombre y el primer apellido, y el texto completo. Se eligió entre tres propuestas (estuche, diploma y a todo color).
- La segunda carrera tiene la misma hoja («Otra insignia de»). Igual en el PDF. En un teléfono bajo las medallas se achican (la de la Cruz también, para que sigan iguales). Sin migración.

## El sello de bienvenida, una medalla (2027-01-01)

- El primer sello del pasaporte pasa del barquito de líneas a una medalla de borde ondulado: «Bienvenida a la inducción», el símbolo de la subtemática en su color y una banda «PUJ · 2710».
- Se eligió la medalla entre tres bocetos (medalla, portal y matasellos). Igual en el PDF. En una temática sin símbolos lleva el dibujo sencillo de la cultura, y el sello propio que haga la carrera sigue mandando. Sin migración.

## Los sellos, sobre el papel (2026-12-31)

- Las hojas de sellos ya no usan tarjetas: los sellos de siempre van **sobre el papel**, en tres filas de dos (seis por hoja), y un aro tenue marca dónde caerá el siguiente. Se probó desordenados, como en migración, y se prefirió ordenados.
- La frase de cada uno («Primera base: ya rompiste el hielo») aparece al tocar el sello. El PDF queda igual que la pantalla.
- No necesita migración.

## La hoja de cierre es la llegada (2026-12-31)

- En vez de contar sellos, compañeros y comités, el cierre de cada inducción muestra una **medalla con el puesto** del grupo, un **mapa** de sus encuentros hasta la meta (ganados y perdidos) y el marcador. Al tocar el mapa se ven los rivales.
- Lo destacado es el recordatorio: **«Lo importante es servirle a los neos»**.
- Los resultados aparecen **solo cuando la Carrera se finaliza**; antes dice «Resultados por anunciar». Quien no corrió con un grupo ve el podio. Igual en el PDF.
- Necesita la migración 0077.

## La próxima parada y la carta a tu yo del futuro (2026-12-31)

- La primera hoja en blanco del pasaporte es ahora un **pase secreto** de la siguiente inducción: azul noche, con el destino en «???», temática, grupo y comité tachados y el sello «Clasificado».
- Lo único que sube a bordo es una **carta a tu yo del futuro**: se escribe a pantalla completa, se confirma y queda **sellada**. Nadie la lee desde la app hasta que empiece esa inducción, ni quien la escribió ni el coordi.
- Cuando empieza, la carta aparece en el pasaporte en su sobre, antes del pase de la que sigue.
- En el PDF salen el pase y las cartas ya abiertas. Necesita la migración 0076 (sin ella el pase sale sin el botón).

## Las cartas van en un sobre (2026-12-31)

- La hoja de cada carta es ahora un **sobre cerrado** del color de la subtemática, con lacre dorado, «Para …» y quién la envía. **No se ve nada de lo que dice** hasta abrirlo.
- Al tocar el sello salta el lacre, se levanta la solapa y la carta se lee a pantalla completa, con botones para agrandar la letra y la firma al final.
- Una carta que nadie ha escrito todavía es un sobre sin lacre que espera.
- Las cartas pueden ser **largas: 3000 caracteres** (antes 700). Necesita la migración 0075.
- En el PDF la carta sale completa en las hojas que necesite (antes se cortaba a las 17 líneas).

## El pase dorado: la hoja de tu grupo o tu base (2026-12-31)

- La hoja del grupo (o de la base) es ahora un **pase de abordar dorado**: «Pase dorado · Inducción 2710», la foto completa, la ruta PUJ → grupo, el nombre y el código de barras. Al tocar la foto se abre el sello dorado de siempre.
- Los compañeros van como **tarjetas**: foto, apodo, carrera y puesto, con la persona primero («Tú»). Para una base dice «Tripulación». Con más de tres van de a cuatro, sin la carrera.
- Ya no se repite el nombre del grupo, y en un teléfono bajo la foto se achica para que todo quepa.
- Sin grupo o sin base todavía, y para quien coordinó, la hoja sigue como antes. Igual en el PDF.
- En el PDF el pie de las hojas (las dos líneas de lectura y el número) se montaba sobre la franja de abajo y el borde: ahora queda dentro. La portada de cada inducción y las hojas en blanco se acomodaron.

## La hoja que revela tu comité, a todo color (2026-12-31)

- La hoja es entera del **color del comité** y **negra y dorada para quien lo coordinó**: «En 2710 fuiste de» (o «eres de», si la inducción sigue en curso), el logo grande, el nombre, el lema y el **equipo como fotos instantáneas**, con la persona incluida («Tú») y los coordis primero, con marco dorado y corona.
- La descripción del comité ya no va en la hoja: se abre al tocar el logo, en la misma ventana de «Tus comités». La hoja dejó de cortarse y ya no repite «Eres parte de este comité».
- Un color muy claro elegido por el coordinador se oscurece solo para que las letras blancas se lean. Con muchas personas las fotos se achican.
- Igual en el PDF. Elegida entre tres propuestas.

## «Tus comités»: una colección de sellos de entrada (2026-12-31)

- Las tres hojas «Quiénes son» del principio se volvieron **una hoja con un sello por cada inducción** en un comité, como los sellos de entrada de un pasaporte: cada comité con su forma (hexágono, boleto, estrella, flor, octágono, arco), su dibujo en una sola tinta y el número de la inducción en una franja. **Dorado y con dos estrellas donde la persona fue coordi.**
- Los comités que no ha vivido van en punteado abajo, como «Los otros comités»; quien nunca ha estado en uno ve los seis esperando. Seis sellos por hoja; después, una segunda.
- Al tocar un sello (o uno en punteado) se abre la ventana del comité: su logo, «Tu historia», la frase y qué es.
- Se quitó la hoja vacía «Sin comité todavía» de cada inducción. La hoja que muestra tu comité, tu coordi y tus compañeros no cambió.
- En el PDF va la misma hoja y, como no se puede tocar, detrás siguen las hojas «Quiénes son». Elegido entre tres propuestas.

## «Tu generación», como la página de un anuario (2026-12-31)

- Franja del color del sello con el nombre, el sello montado en un disco sobre el borde y las fotos como de álbum, tres por fila, con el apodo en la letra de la app (sin cursiva). La propia va en dorado. Con dos generaciones, el disco se alarga para los dos sellos. Igual en el PDF.
- Se quitó «Contigo, N personas de tu generación»: las fotos ya lo dicen. Elegido entre tres propuestas.
- Las fotos del álbum son cuadradas, como se guardan: el primer marco, apaisado, les cortaba la cabeza y la barbilla. La franja y el disco se redujeron para que sigan cabiendo nueve. Una foto antigua alta se encuadra hacia arriba, donde está la cara.

## Las hojas de cada subtemática, a juego con su medalla (2026-12-31)
- «Tu subtemática» es azul y oro como la medalla y todo cuelga de un estandarte del color de la cultura: la medalla y, debajo, una placa con el logo y el nombre del grupo de carrera en dorado (elegido entre tres propuestas). Se quitaron la frase de la cultura, «Tu grupo de carrera» y «Con tu grupo te tocó…», que repetían lo que ya se ve.
- Las demás hojas de esa subtemática llevan marco doble dorado, línea de puntos y el símbolo de su medalla como marca de agua. Igual en el PDF.
- Solo para las subtemáticas de Mitologías que tienen medalla; las otras temáticas siguen en papel (también sin los tres textos).

## Una medalla para cada subtemática de Mitologías (2026-12-31)

- Nórdica, Griega, Mexicana, China y Egipcia tienen ahora su propia medalla, hecha a partir de la general: el mismo marco (cuerda, laureles, estrellas, «2710») con su nombre y su símbolo en grande. Se ven en la hoja de la subtemática del pasaporte, en su ventana, en el PDF, en Temática y en el taller de sellos. Archivos en `public/sellos/subtemas/`.
- Si una carrera hace su propio sello para una subtemática, ese manda. Si la subtemática se renombra, vuelve el sello de aro (el nombre va pintado en la medalla). Las demás temáticas no cambian, ni los visados.

## La portada de la inducción, de toda la temática (2026-12-31)

- La hoja «Inducción 2710 · Temática Mitologías» tomaba el color y los adornos de la subtemática de cada persona. Representa la temática entera: ahora es de esmalte azul y oro, como la medalla de Mitologías, igual para todos, en modo claro y oscuro y en el PDF. Las demás hojas conservan su subtemática.

## La portada no nombra ninguna inducción (2026-12-31)

- Al cerrar el pasaporte desde una hoja de inducción, la portada quedaba con sus líneas OCR («2710<<MITOLOGIAS»). La portada es del pasaporte de toda la vida: ahora muestra siempre las suyas (nombre, carrera y código). El PDF ya estaba bien.

## El pasaporte abierto, en el color contrario al tema (2026-12-31)

- Con el fondo igual al tema, la hoja se perdía. Abierto, el fondo va al contrario: azul de noche en modo claro y claro en modo oscuro. La portada cerrada y *Mi perfil* siguen el tema como la base.

## Ajustes de Mi perfil (2026-12-31)

- El cuadro de la foto es más bajo: la foto a un lado y el nombre, el @ y la carrera al otro. Ya no muestra la generación ni el botón de texto: la foto se cambia con la cámara.
- En *Mi usuario* queda solo «Puedes cambiarlo si el nuevo está libre», y el botón lleva una persona en vez del chulo.
- Se quitó el cuadro de «Este es tu pasaporte personal» de debajo de la portada.

## Mi perfil completo: foto, ojo en las contraseñas y tarjetas (2026-12-31)

- **Foto propia:** arriba va la persona en una tarjeta azul, con su foto en el círculo dorado y un botón de cámara. La foto se acomoda (mover y acercar) antes de guardarla, y también se puede quitar. La cambia el servidor (`api/account.ts`), sin SQL nuevo; la anterior se borra.
- **Ojo** en los cuatro campos de contraseña.
- Cada cosa en su tarjeta, con avisos al escribir («Quedarás como @…», «Mínimo 8 caracteres», «Todavía no coinciden») y la respuesta del servidor dentro de la tarjeta donde se hizo el cambio.

## El pasaporte con el mismo fondo de la base (2026-12-31)

- La pantalla del pasaporte personal (portada cerrada, *Mi perfil* y el pasaporte abierto) tiene ahora el fondo con el patrón, como la base y el corredor, y sigue el modo claro u oscuro. Antes la portada estaba sobre un color plano y el pasaporte abierto sobre un azul casi liso.
- Abierto, la barra de arriba y la de abajo son dos píldoras azules flotantes, como la navegación de la base.
- La nota de «Este es tu pasaporte personal» va en su propia tarjeta para que se lea sobre el patrón.

## El sello ya no pasa por encima de las fotos (2026-12-24)

- En las hojas, el sello caía desde el doble de su tamaño y, todavía invisible, quedaba encima de las fotos: el teléfono las volvía a dibujar y saltaban hasta que terminaba. Ahora cae desde cerca y por encima de todo, sin tapar ninguna foto (generación, comité y grupo). En la ventana emergente sigue la caída grande.

## Las imágenes del pasaporte ya no se ven a medio cargar (2026-12-24)

- Con una conexión lenta, la foto grande de una persona se pintaba por mitades y dejaba el marco dorado vacío abajo. Ahora se ve primero la copia pequeña (que ya está en el teléfono) y cambia a la grande cuando llega completa.
- El sello de una generación con imagen propia (Minichips, toño) aparece cuando su imagen ya llegó, y entonces cae: antes se estampaba un marco vacío que se llenaba después.
- Los retratos muestran las iniciales mientras llega la foto.

## Arreglos de la hoja de generación, las fotos y la identidad (2026-12-24)

- Con dos generaciones, los dos sellos van lado a lado (antes se apilaban y la gente quedaba fuera de la hoja). El aro de tinta sale cuando el sello cae, no antes.
- Los retratos sin foto vuelven a medir lo mismo que los demás.
- En la ventana de una persona, una foto vertical ya no corta el marco dorado.
- En el documento de identidad, el apodo y el grupo van centrados junto a la foto, también en el PDF.

## Las ventanas del pasaporte, como las de los sellos, y cada sello se estampa (2026-12-24)

- Todo lo que se toca en el pasaporte (medallas, sellos, personas y el sello de la temática en la portada de la inducción) se abre en la misma ventana que los sellos del coordinador: cabecera con qué es, la X roja y la pieza sobre papel.
- La medalla sigue balanceándose. Cada sello, en la hoja y en la ventana, cae y se estampa cuando aparece (sin movimiento si el teléfono lo pide).

## La gente en grande, la identidad sin rótulos y las firmas sobre el papel (2026-12-24)

- La hoja de identidad ya no escribe «Apodo» ni «Grupo de carrera»: quedan el apodo y el grupo, en pantalla y en el PDF.
- Al tocar a una persona (generación, comité, grupo o base) sale su foto en grande, su nombre y su carrera. La carrera necesita la migración `0074` aplicada en Supabase.
- Las firmas de las cartas ya no van en un cuadro blanco: se escriben sobre el papel. La vista previa de la firma del coordinador usa el mismo papel.

## Las medallas, en grande y solas (2026-12-24)

- Al tocar la Cruz, una insignia o el sello de la generación, ya no se abre la tarjeta con texto: sale solo la pieza, grande, sobre el azul del estuche, y un botón rojo «Cerrar». Los textos siguen en sus hojas.
- La medalla cae colgada de su broche y se balancea una vez (sin movimiento si el teléfono lo pide). El sello va sobre un círculo de papel, donde su tinta se lee.

## La Cruz San Pedro Claver, como la de verdad (2026-12-24)

- La hoja de la Cruz (en la app, en grande y en el PDF) ya no usa la medalla genérica con el escudo: es la medalla real, dibujada a partir de una foto. Broche dorado, cinta amarilla, blanca y celeste, disco dorado liso, la cruz de ocho barras en relieve y «S. PEDRO CLAVER» grabado.
- Es la cara del nombre; la del escudo no se dibuja (no hay foto de ella).
- Las insignias de cada carrera conservan su medalla, su color y su logo, pero cuelgan del mismo listón que la Cruz (mismo largo, con celeste) y ya no llevan «Javeriana» arriba: solo el nombre del grupo abajo.
- La Cruz y las insignias salen del mismo tamaño en las hojas, al abrirlas en grande y en el PDF.

## El sello dorado, en el pasaporte de la 2710 (2026-12-24)

- La portada de la inducción (en la app y en el PDF) preguntaba por la clave exacta `mitologias`, pero cada carrera guarda su copia de la temática (la 2710 es `c2710`): salía el emblema genérico. Ahora se pregunta de qué plantilla viene la temática (`isMythology`).
- En los datos de ejemplo la clave sí era `mitologias`; por eso no se había visto.

## Las personas del pasaporte, como fotos de documento (2026-12-24)

- La generación, el comité, el grupo y la base muestran a la gente igual: fotos cuadradas del mismo tamaño en filas centradas, con el apodo debajo (las píldoras sueltas en zigzag se cortaban y se veían desordenadas). Quien lee y quien coordina tienen marco dorado; el coordi, además, corona. Sin foto, las iniciales sobre el color de la página.
- En la página del comité el logo y su frase van lado a lado, para que la gente se vea sin bajar. El PDF dibuja lo mismo.
- De paso: el nombre del sello de la generación (arco) ya no queda tachado por su propia línea.

## El sello de Mitologías, en dorado premium (2026-12-24)

- El sello de la temática es el dibujo nuevo del coordinador, sin redibujar nada: el cordón, «MITOLOGÍAS» y «2710», los laureles, el árbol y los cinco símbolos (Mjölnir con los cuervos, el casco griego, la piedra del sol, el dragón y el ojo de Horus), acuñado como medalla de oro sobre esmalte azul, con relieve y un brillo suave.
- Ya no toma el color de cada pantalla: lleva sus propios colores en el pasaporte, en el panel y en el PDF. La imagen (`public/sellos/mitologias-oro.webp`) ya trae el oro, el esmalte y el relieve pintados píxel a píxel; `MythologySeal` solo le pone el borde y el brillo. Recortarla a una forma de un color y volver a pintarla perdía el grabado fino del casco y de la piedra del sol.
- Se probó antes una versión redibujada en una sola tinta, como los sellos de las bases; no gustó y se descartó.

## El sello de la temática Mitologías, con los cinco símbolos (2026-12-23)

- El sello general de Mitologías (`MythologySeal`) deja de ser la estrella de cinco puntas dibujada con código y pasa a ser el boceto del coordinador: el anillo con «MITOLOGÍAS» y «2710», el árbol de la vida al centro y un símbolo por cultura (Mjölnir, la columna, la piedra del sol, el dragón y el ojo de Horus).
- Es una imagen ya convertida a una sola tinta (`public/sellos/ink/mitologias.png`, blanca donde hay tinta y transparente donde no), igual que los sellos de las bases: se dibuja con `InkPicture` y toma el color de quien la pinte (portada de la inducción del pasaporte, panel de Carreras y temáticas, PDF). El PDF la incluye con `MYTHOLOGY_SEAL_FILE` antes de dibujar.
- El «2710» va dentro de la imagen: para una inducción con otro número habrá que hacer otra imagen o pasar el número como texto.

## El pasaporte, quinta mano: la Cruz San Pedro Claver, el texto de cada insignia editable y nada de palabras cortadas (2026-12-23)

- **La Cruz San Pedro Claver, una sola vez.** Una hoja nueva (`kind: 'cruz'`) va justo después del documento de identidad y antes de las hojas de insignia: explica qué es la Cruz (una de las distinciones más altas de la Javeriana, que se entrega cada año hacia la fiesta del santo a un estudiante de cada carrera de pregrado por sus calidades humanas y su compromiso con los ideales javerianos) y por qué importa en la comunidad. Las hojas de «Tu insignia» ya no la repiten: hablan solo de la carrera. Dibuja la medalla de la app (`CruzClaver`, `MedallaBadge` general con «S. Pedro Claver» y el escudo de la Universidad en el esmalte; `contain` muestra el escudo entero). No había foto oficial a mano: si el coordinador la tiene, se cambia ese dibujo. Tocar la medalla la abre en grande (`CruzStory`). En el índice entra en «Tu identidad».
- **El texto de cada insignia lo escribe el coordinador.** En `/admin/insignias`, cada tarjeta (la general y las de los cinco grupos) tiene «Editar texto»: una ventana emergente con el texto (párrafos separados por una línea en blanco, hasta 1500 caracteres) y «Volver al texto de la app». Se guarda en `badges.passport_text` (migración **0073**; `lib/badgeTexts.ts` lo guarda en memoria cuando `loadCatalog` lo lee). Sin texto propio se usa el de la app; antes de aplicar la 0073 todo sigue funcionando con los textos por defecto.
- **Sin guiones al cortar palabras.** Todo el pasaporte (hojas, cartas, comités, insignias) usa `hyphens: none`; para que el texto justificado no abra huecos, las hojas tienen menos margen lateral, `text-wrap: pretty` y un espaciado de palabras algo más cerrado.
- **Portada solo con el logo del grupo.** Sin la placa ni el aro doble: queda el logo dorado del grupo, más grande, en la app y en el PDF.
- **PDF.** Página de la Cruz (el escudo se convierte en PNG para que se dibuje dentro de otro SVG), insignias con párrafos propios y la portada sin placa.

## El pasaporte, tercera mano: portada dorada, hojas propias de insignia y generación, la canción como aviso y la gente con foto (2026-12-12)

- **Portada.** El logo del grupo de carrera vuelve a ir **dorado** (`GroupLogo gold`) sobre la placa azul; el color del grupo se queda en las hojas de papel (la de la subtemática).
- **Identidad.** Sin el logo del grupo en el encabezado, el apodo sin «», sin la tarjeta de la canción, sin la insignia ni los sellos de generación e «Ingresó a inducción» (ese dato ya está escrito): quedan la foto (más grande), el apodo, el grupo de carrera y los datos.
- **Una hoja para cada insignia.** La de la carrera y, en doble programa, la de la otra carrera, cada una sola, grande y con lo que significa (`kind: 'insignia'`). **Una hoja para la generación** con su sello y quiénes son de ella (`kind: 'generation'`), la persona primero como «Tú». Las tres quedan en el capítulo «Tu identidad» del índice.
- **La canción** ya no ocupa una hoja: es un botón redondo en la barra (el disco con la carátula girando, un anillo que se llena con los 30 s y un símbolo de play/pausa) presente en todas las páginas, y un **aviso** que baja de la barra solo cuando empieza o se detiene la música y se va a los 4 s (`SongPill`). El cuaderno ya no trae su número de página: lo cuenta la barra de abajo.
- **La pareja del grupo** (o el trío, o los inductores de la base) en tarjetas con foto redonda y apodo; **el comité** muestra al coordi con su foto y a los compañeros de comité por apodo.
- **Base de datos.** Migración 0072: `my_passport_people()` devuelve solo a la persona que inició sesión, de sus propios registros, a quien comparte su grupo o su base, su comité o su generación, con nombre, apodo y foto (nada más de su fila). Sin aplicarla el pasaporte abre igual: la pareja sale con iniciales y las hojas de comité y generación no traen gente. **Pendiente de aplicar a mano** (y la 0071 también).
- **PDF.** Misma portada dorada, identidad sin logo, una página por insignia y una de la generación, la pareja con foto y el coordi con sus compañeros en la página del comité.

### El documento de identidad, con el color del grupo (2026-12-12)

- La hoja de identidad dejó de ser plana: una tarjeta con la foto de marco grueso, el apodo grande y el grupo de carrera, una banda dorada con un chip, las casillas de datos con una franja del color del grupo y, al pie, un código de barras con el usuario y el número del pasaporte.
- Todo se imprime con el color del grupo de carrera (`groupStyle`): el color puro para los dibujos y uno más oscuro para las letras, de modo que un grupo claro (amarillo) se lea sobre el papel. El logo del grupo es la marca de agua de la hoja.
- El PDF dibuja lo mismo (`mixHex`, `barcode`); la canción se escribe en una línea porque ahí no hay aviso.

### La portada con grabado propio, el botón de abrir y la zona de lectura óptica (2026-12-23)

- La portada dice solo «Inducción» (antes «Inducción Javeriana»), en la app y en el PDF.
- El remolino del fondo de la app ya no está en la portada: tiene su propio grabado de seguridad (anillos finos dorados que nacen en el medallón y en las dos esquinas de abajo, sobre una trama de tela), más una sombra en el lomo. El PDF dibuja los mismos anillos.
- «Toca para abrir» es ahora una pastilla de lámina dorada con una huella y un anillo que late hacia afuera (`pp-hint`; quieto si el teléfono pide menos movimiento). En un teléfono bajito la portada aprieta el aire para que todo quepa.
- La zona de lectura óptica (las dos líneas `P<PUJ<<…`) respira: las «<» del relleno van más suaves, hay más espacio entre letras y entre líneas, tanto en la portada como en cada hoja y en el PDF. La hoja de identidad se apretó un poco para seguir cabiendo entera.
- El papel de las hojas suma anillos finos en dos esquinas, además del grano. En el PDF, el texto de la hoja de insignia ya no se pisa con la zona de lectura.

### La hoja de identidad, quieta y centrada (2026-12-23)

- La universidad y el nombre van centrados, en la app y en el PDF.
- Se quitaron la etiqueta dorada «Inductor» bajo la foto y la franja dorada «Documento de identidad · PUJ». El dato de entrada dice solo «Ingresó».
- La hoja es estática: todo el contenido cabe sin desplazarse (el alto libre se reparte entre los bloques; la foto es más grande en teléfonos altos y se encoge en los bajitos, donde además se quitan las barras del código; con doble carrera la foto y los espacios se achican). Solo se desplazaría como último recurso.

## El pasaporte, segunda mano: logo de cada grupo, hoja con textura, cierre y sellos que se estampan (2026-12-11)

- **El logo del grupo de carrera.** La portada y la página de identidad dejan de usar la marca genérica: dibujan el logo que se hizo en «Carreras y temáticas» (el sello de la insignia del grupo, del color del grupo: Sistemas naranja, Biomec verde, Tronicas rojo, Industrial amarillo, Civil azul, o el que escogió el coordi). En la portada va sobre una placa azul de noche con anillos dorados. `lib/groupLogo.ts` (`groupLogoOf`) lo resuelve y `loadCatalog` ahora lee también `badges.group_id` (sin la 0055 sigue funcionando con el dibujo de la carrera). Está en el PDF también.
- **Lo que se desbordaba.** La causa era una sola: un `.leaf-body { flex: 1 0 auto }` más viejo hacía crecer el cuerpo de la hoja y lo de abajo quedaba cortado y sin scroll (por eso faltaban la doble carrera y la insignia con la Cruz San Pedro Claver de la identidad). Ahora el cuerpo es `flex: 1 1 0; min-height: 0`, se desplaza solo hacia arriba y abajo y su barrita dorada vive en el margen, no sobre el texto. Los sellos de la identidad caben en tres columnas; la portada se mide con su propio alto para que «Toca para abrir» nunca toque el marco.
- **Texto justificado** con guiones en cartas, comités, descripciones y notas; sin choques con los márgenes.
- **Índice fijo:** ya no se mueve hacia los lados (`overflow-x: hidden`, `touch-action: pan-y`).
- **Aprovechar el espacio.** La hoja de la subtemática, del comité, del grupo o base y del cierre reparte su alto; los comités traen su descripción y una tarjeta «Coordinas / Eres parte»; las cartas tienen renglones de cuaderno en toda la hoja, el saludo con el apodo en letra cursiva y la firma al pie; marca de agua grande de la cultura (o del logo del grupo en la identidad).
- **Papel con textura y sombras:** grano de papel (`public/papel.svg`), hojas apiladas debajo a la derecha, sombra del lomo y luz cálida arriba.
- **La tarjeta de la canción** es un tocadiscos: el disco gira mientras suena, barras que bailan y una línea que se llena con los 30 s.
- **Página de cierre** al final de cada inducción (en la pantalla y en el PDF): «Hasta la próxima» (o «Sigue la aventura» si la inducción sigue), su sello, cuántos sellos, compañeros y comités, un mensaje y la firma de la persona.
- **El momento de estampado:** cada sello nuevo cae grande, golpea la hoja (y vibra el teléfono donde se puede) y deja un anillo de tinta, una sola vez por teléfono (`lib/stampSeen.ts`); al tocar un sello, el grande vuelve a caer. Respeta «reducir movimiento».
- Pruebas nuevas: `group-logo.test.ts` y guardas estáticas de la portada, el cierre, el estampado, el papel y la tarjeta de la canción.

## El pasaporte, rediseñado: pantalla completa, índice y un orden fijo por inducción (2026-12-11)

- **Portada.** Cerrado, el pasaporte es solo la portada, del tamaño del teléfono, con la insignia del grupo de la carrera de la persona (la medalla que se hizo para cada grupo, con su logo si el coordi lo subió), no la marca genérica. Marco doble dorado, patrón, brillo que la cruza y el MRZ abajo.
- **Pantalla completa.** Al tocarla la portada gira (empieza la canción) y el cuadernillo ocupa TODA la pantalla (`.pp-screen`, un portal encima de la app) hasta que se cierra con la X: eso detiene la canción y devuelve la portada. Esc cierra primero el sello, luego el índice y al final el pasaporte. La barra de arriba dice el capítulo y la página; abajo, barra de progreso y anterior / siguiente. Deslizar de lado sigue pasando las páginas.
- **Índice.** Botón en la barra: capítulos (identidad, comités, una inducción cada uno, lo que viene) y cada página por su nombre con su número; un toque lleva a ella. Está en `lib/passportIndex.ts` (con prueba) y `PassportIndex.tsx`.
- **Orden de cada inducción** (`pageSpecsOf`): portada de la inducción (número y temática) → palabras de TODOS los coordis → subtemática con el grupo de su carrera → palabras del coordi de su grupo → comité y palabras de su coordi → grupo o base (con su sello dorado y con quién corre o con quién está en la base) → sellos, cada uno con un mensaje genérico (`visaNote`: «Atrio · tu primera llegada», «Primera base: ya rompiste el hielo»…). El PDF sigue el mismo orden.
- **Canción** sin barra de volumen: lo maneja el teléfono.
- **Migración 0071** (`my_passport_context()` devuelve en `partners` también a los otros inductores de la misma base). Sin ella el pasaporte funciona igual y dice «Nadie más contigo en esta base todavía».
- Papel con más detalle: cinta de lámina, marco doble, luz cálida arriba, primera letra grande de las cartas del color de la cultura. Verificado en `/preview/pasaporte-corredor` (pantalla completa, índice, cada página) a 375 px y a 1280 px, y el PDF en `/preview/pasaporte-pdf`.

## El corredor solo escucha sus cruces (2026-12-11)

Con 22 grupos, cada cambio en un cruce de la carrera llegaba a todos los teléfonos (Postgres Changes cuenta un mensaje por oyente), y al cerrar varias bases a la vez eso podía pasar de los 100 mensajes por segundo del plan gratis. `useRealtimeReload` ahora acepta una tabla con su filtro (`{ table, filter }`) y la pantalla del corredor sigue `matches` solo con `team_a=eq.<su grupo>` y `team_b=eq.<su grupo>`: recibe los cambios de sus propios cruces. Los puntajes ya le llegaban solo de sus cruces (RLS). Los borrados no pasan por un filtro: los cubre el refresco de 20 s. Sin cambios en la base de datos. La pantalla de la base sigue `matches` con dos filtros: los cruces de SU base (`base_id=eq.<su base>`) y todo cruce que termina (`status=eq.finished`), porque los grupos que caminan hacia ella empiezan su reloj cuando termina su cruce anterior en otra base. Cualquier otro cambio en un cruce ajeno ya no le llega (lo cubre el refresco de 20 s).

## Pruebas de 11 bases y 22 grupos y lo que salió de ellas (2026-12-11, migración 0070)

El agente `carreapp-tester` simuló la carrera real (11 bases, 22 grupos, 121 cruces, 11 rondas) contra las migraciones de verdad: todo pasó, y dejó `tests/db/carrera-22-grupos.test.ts` y `tests/db/delays-paridad-22.test.ts` (calendario, fases, rondas de descanso, empates, avisos a 44 teléfonos, GPS, privacidad, y que `check_delays()` y `lateTeams()` nombran siempre los mismos pares). De su informe se arregló:

- **Tope de recordatorios de demora (0070):** `check_delays()` ya no repite «Llevas X min en el traslado» cada 30 s sin fin: cada grupo atrasado lo recibe al pasarse del tiempo y se le recuerda cada 2 minutos, como máximo 4 veces (tabla `delay_reminders`, sin lectura para nadie). En el teléfono del corredor el sonido sigue la misma cuenta (`useRepeatingAlert(…, 120000, 4)`); el cartel queda mientras dure la demora. La 0070 quedó aplicada en producción el 2026-12-11.
- **«Bases sin confirmar llegada» para el coordi** (`UnconfirmedBanner`, `lib/unconfirmed.ts`): una franja arriba de cualquier pantalla del panel mientras la carrera está iniciada. Aparece cuando un grupo lleva más de 2 minutos de más hacia una base que no confirmó la llegada, suena una vez por cada caso nuevo (no en bucle) y ofrece «Avisar a la base» y el camino al Radar.
- **Notificaciones que no se borran entre sí:** el service worker retira solo los recordatorios de demora anteriores (etiqueta `late-…`); un aviso del coordi («Receso 5 min») queda en la pantalla de bloqueo hasta que la persona lo cierre.
- **El corredor descarga solo sus cruces** (unos 11 en vez de 121) y el número de rondas aparte.
- **Avisos masivos:** «Todos los grupos» y «Todas las bases» piden confirmación diciendo a cuántos llegan; el registro de operaciones dice a quién fue cada aviso y a cuántas personas.
- **Radar:** botón **Pantalla completa** (ventana que ocupa toda la pantalla, con la lista de grupos al lado que se oculta; Esc la cierra; en el teléfono el mapa arriba y la lista abajo); las pastillas del círculo ya no se pisan entre sí ni tapan una base (`spread` en `lib/radarRing.ts`); los chips y botones del Radar y de Avisos miden 44 px.
- **Sobraba:** una vez iniciada la carrera ni el orden de las bases ni los cruces se pueden cambiar (el botón de borrar y los descansos desaparecen y el círculo se bloquea); antes de iniciar, mover una base con cruces escritos pide confirmar y los borra para volver a armarlos; las fichas de empate del cierre ya no llevan el «1».
- **Falta** (no se hizo): la prueba con teléfonos reales y la cuota de Realtime de Supabase; y la migración que evita que Finalizar, Reabrir, Finalizar deje dos copias en el historial (la prueba está marcada como fallo esperado).

## Cierre y validación de la carrera (2026-12-11)

Cuando el coordi pulsa «Terminar carrera» ahora hay una guía para cerrar bien, en el mismo estilo de Preparación (sin migración):

- **Panel «Cierre»** en Resumen y control, arriba del control de estado, mientras la carrera está **Terminada**: «Faltan N cruces por cerrar» o «Todo en orden: ya puedes finalizar», con los números (cruces cerrados, ítems registrados, invalidados, correcciones) y fichas de **lo que falta para cerrar** (cruces sin terminar, con lo que le falta a cada uno: «falta pregunta, barra»), y **para revisar**: empates que tocan el podio (se desempatan en la vida real), ítems invalidados y correcciones del coordi. Debajo, **el podio** tal como quedaría, y botones: *Ir al primer cruce abierto* (abre Puntajes en esa ronda y lo resalta), *Revisar puntajes y correcciones* y *Descargar resultados*. Los botones que cambian el estado siguen siendo solo los de abajo (nada se controla dos veces).
- **Las confirmaciones** de «Terminar carrera» y «Finalizar carrera» dicen cuántos cruces siguen sin terminar y que sus puntos no cuentan hasta registrarlos o invalidarlos (no impiden hacerlo: el coordi decide).
- **Puntajes** con el estilo nuevo: título, resumen («12 de 22 cruces terminados», puntos repartidos, invalidados, correcciones) y `?ronda=…&cruce=…` para llegar directo a un cruce.
- La lógica es pura (`lib/closure.ts`, `tests/unit/closure.test.ts`); `/preview/cierre` dibuja el panel (`?listo=1` con todo cerrado).
- Arreglo de paso: las fichas de «lo que falta» ya no desbordan en pantallas angostas cuando traen nombres largos.

## El círculo del Radar (2026-12-11)

En el mapa real las bases están cerca y los grupos caen unos sobre otros y sobre las banderas de las bases: con 22 grupos no se leía. Como las bases forman un círculo (su orden en la carrera, en el sentido del reloj) y cada grupo camina de una base a la siguiente, el Radar ahora trae dos vistas y abre en **Círculo**:

- **Círculo:** las bases sobre una circunferencia, siempre en el mismo sitio, y cada grupo **en el tramo que camina**, a la fracción del camino que su GPS en vivo ya recorrió (se mide en el suelo entre la base de la que viene y la base a la que va). Los que van en el sentido del reloj caminan por fuera del anillo y los que van al contrario por dentro; los que esperan en la puerta se agrupan junto a su base; los que caminan **sin posición** no se inventan: quedan en una bandeja debajo («Sin posición para ubicarlos en el círculo»). En el centro, cuántos caminan y cuántos están en demora. Tocar una base o un grupo hace lo mismo que en el mapa: lo resalta y atenúa el resto.
- **Mapa:** el campus real con el GPS en vivo, como antes (para ver dónde están físicamente).
- La lógica es pura (`lib/radarRing.ts`, `tests/unit/radar-ring.test.ts`) y se dibuja en SVG (`RadarRing`); `/preview/radar` abre en el círculo (`?vista=mapa` para el mapa).

## El centro de avisos del coordi (2026-12-11, migración 0069)

Antes un aviso siempre iba atado a un cruce: el coordi no podía decir «receso de 5 minutos» a todas las bases ni escribirle a un grupo suelto, y no sabía si se había leído. Ahora, mientras la carrera está **iniciada**, hay una **campana «Avisos» siempre a la mano** (flotante, en cualquier pantalla de la carrera; con un número rojo cuando hay avisos tuyos sin confirmar):

- **Nuevo aviso:** eliges a quién (**todas las bases**, **todos los grupos**, **una base** o **un grupo**, con chips por código de base o número de vuelo), un **mensaje rápido** (distintos para bases y para grupos: «Ya pueden dejar rotar a los grupos», «Receso de 5 minutos», «Revisen que el GPS esté activo»…) o el tuyo (hasta 200 caracteres) y lo envías; llega como notificación y le suena el teléfono.
- **Enviados:** los avisos de las últimas 3 horas (también los de demora y los que apuran las bases), con a quién fueron, hace cuánto y **cuántos entendieron** («3 de 6 entendieron», barra de avance).
- **En los teléfonos** el aviso del coordi ahora tiene el botón **Entendido** (antes una X): al tocarlo el coordi lo ve en vivo. Quien tiene la app cerrada lo recibe por notificación.
- **Base de datos (0069, hay que aplicarla a mano):** `alerts.match_id` es opcional y el aviso tiene destinatario (`alerts.audience`: `match`, `all_teams`, `all_bases`, `team`, `base`) y guarda a cuántos se envió (`recipients`); tabla nueva `alert_acks`. Una base sigue pudiendo avisar solo a los grupos de SU cruce. Hasta que se aplique, los avisos de cruce de siempre funcionan igual, la campana avisa «Falta aplicar la migración 0069» al enviar a todos y los teléfonos no confirman.
- La lógica está en `lib/notices.ts` (pura, `tests/unit/notices.test.ts`); la base de datos, en `tests/db/centro-de-avisos-0069.test.ts`; `/preview/avisos` dibuja la ventana (`?tab=enviados`).

## El Radar para 22 grupos a la vez (2026-12-11)

Con unos 22 grupos caminando al mismo tiempo un mapa de puntos no se puede leer, así que **En carrera → Radar** se rehízo con el mismo estilo de Preparación (sin migración):

- **Arriba**, el resumen: «N de 22 grupos con GPS», en demora, sin señal, en ruta y en puerta, y debajo, en fichas, quiénes están en demora (con los minutos) y quiénes no mandan posición (su corredor del GPS no la comparte), más las bases sin ubicación. Si no hay nada: «Todo en orden».
- **Lista ordenada por urgencia** (demora, sin señal, en ruta, en puerta, aterrizados) con filtros con conteo (Todos, En demora, Sin señal, En ruta, En puerta) y una fila por grupo: código de vuelo, nombre, estado y «Hacia ATR Atrio · a 140 m». Los grupos en demora o sin señal traen una **campana** para avisarles al momento (el mismo aviso de siempre al corredor de ese grupo).
- **Mapa con pines pequeños**: cada grupo es una pastilla con su número de vuelo (213) y el borde del color de su estado (verde en ruta, dorado en puerta, ámbar posición vieja, rojo demora); el nombre solo se ve al elegirlo. El mapa abre **visto desde arriba** y se vuelve a encuadrar solo hasta que la persona lo mueve.
- **Ver una base**: una fila de chips con el código de cada base y cuántos grupos van para allá; al tocar uno el mapa muestra **solo esa base y los dos grupos que van hacia ella** (y la lista igual). Tocar un grupo (en la lista o en su pin) lo muestra solo, con su base y la línea entre ambos; «Ver todos» vuelve.
- En el celular el mapa va primero y la lista debajo. La lógica está en `lib/radar.ts` (pura, con `tests/unit/radar.test.ts`); `/preview/radar` dibuja la pantalla con 22 grupos y 11 bases (`?base=3`, `?grupo=5`, `?filtro=demora`).

## El orden de la preparación: 8 pasos, cada uno después de lo que necesita (2026-12-11)

- **Orden nuevo:** Configuración, Temática, Grupos, Bases, **Usuarios**, **Cruces**, **Inductores**, Pasaporte. Usuarios sube al 5 porque habilitar exige grupos, bases y usuarios: antes quedaba al final, detrás de cuatro pasos opcionales, y se descubría tarde que faltaba.
- **Tiempo de cada tramo → Cruces.** Los tramos salen del cronograma, así que Configuración (paso 1) esperaba algo de un paso posterior. Configuración queda con el tiempo general y la carga por archivo, y siempre puede estar lista; Cruces cierra con «Alertas de demora» (el tiempo de cada tramo).
- **Coordis y comités → final de Inductores.** No tenía nada que llenar: solo mostraba lo que se decide en Inductores. Ahora es una sección al final de esa pantalla (con las mismas personas, así que un cambio se ve al instante) y la dirección vieja `/comites` abre Inductores. Quedan 8 pasos.
- **Iniciar exige cruces (migración 0068):** la base de datos rechaza iniciar una carrera sin cruces y el botón Iniciar queda apagado con una nota. Habilitar sigue igual.
- **Pruebas:** `npm run check` completo; vistas de prueba en computador y celular. La 0068 ya está aplicada en producción.

## La app se repara sola (2026-12-11)

- Un navegador quedó en blanco para siempre (otros no) tras recargar muchas veces mientras se instalaba una versión nueva: guardaba una copia vieja o a medias de la app. Ahora, si un archivo de la app no carga, borra esa copia (service worker y caché) y se recarga sola, como mucho una vez por minuto; la sesión no se toca. Si nada se dibuja a los 12 s, la propia página hace lo mismo. Y si algo falla al dibujar, sale una pantalla con el motivo y los botones Recargar y Reparar en vez de una página en blanco.
- **Pruebas:** `npm run check` completo; en la vista de prueba (`/preview/error-app`, computador y celular) y probando que borra la caché, recarga y no entra en bucle. No probado en un navegador con la copia vieja real.

## Sin huecos en los pasos de preparación (2026-12-11)

- Los cuadritos de lo que falta ocupaban solo una parte del ancho: ahora se lo reparten, en los 9 pasos. La última fila de rondas (Cruces) y de «qué le toca a cada grupo» (Temática) también llena el ancho, y en Grupos una tarjeta con menos corredores usa el alto que tiene. Las tarjetas con foto o carné conservan su tamaño.
- **Pruebas:** `npm run check` completo y revisión en la vista de prueba. Sin migraciones. No probado con una cuenta real.

## Resumen y control rediseñado (2026-12-11)

- **Preparación:** arriba cuántos de los 9 pasos están listos y los 9 en fila; el control de estado en línea con una caja que dice en cuál está y qué se puede; y una ficha por paso con lo que falta en cuadritos. Antes cada paso salía dos veces, una con las frases completas y otra como ficha.
- **Ajuste:** las fichas en cuadrícula se estiraban al alto de la más larga y quedaban casi vacías. Ahora los pasos con pendientes van a lo ancho, uno por fila, y los listos en fichas pequeñas.
- **Arreglo:** mientras cargaba podía decir que no faltaba nada y encender «Habilitar carrera» (la base lo rechazaba igual). Ahora espera la respuesta.
- **Pruebas:** `npm run check` completo y revisión en la vista de prueba a tamaño de computador y de celular. Sin migraciones. No probado con una cuenta real.

## Configuración rediseñada (2026-12-11)

- **Configuración (paso 1):** resumen arriba; el tiempo general con botones grandes y valores usuales; los tramos en una tarjeta por base, con la barra de guardar solo cuando hay cambios; y la carga desde archivo en tres pasos con recuadro para soltarlo y las cuentas por sección.
- **Arreglo:** un archivo cuya sección «Carrera» nombraba una que no existe creaba una carrera sin código ni temática. Ahora nunca crea carreras: carga en la abierta y lo avisa.
- **Pruebas:** `npm run check` completo y revisión en la vista de prueba a tamaño de computador y de celular (incluido un archivo con una fila mala). Sin migraciones. No probado con una cuenta real: guardar tiempos, calcular con el mapa y cargar un archivo contra Supabase.

## Temática rediseñada (2026-12-11)

- **Temática (paso 2):** el sello de la temática en el resumen; la caja «Nueva subtemática» primero; una tarjeta por subtemática con su sello y quién la usa, editada en una ventana; y la subtemática de cada grupo de carreras se elige viendo los sellos, sin listas desplegables.
- **Menos repetido:** se quitó la lista de sellos del final (cada sello está en su tarjeta) y la opción «borde», que no cambiaba nada en el pasaporte.
- **Pruebas:** `npm run check` completo y revisión en la vista de prueba a tamaño de computador y de celular. Sin migraciones. No probado con una cuenta real: agregar, guardar, quitar y asignar contra Supabase.

## Grupos rediseñado y los avisos en cuadritos (2026-12-11)

- **Avisos (todos los pasos):** lo que falta ya no es una lista de frases largas: son cuadritos con la cantidad, de qué y los nombres, separados en lo que impide habilitar y lo recomendado (`StepGaps`).
- **Grupos (paso 3):** la caja «Nuevo grupo» va primero; cada grupo es una tarjeta con su número de vuelo, la foto, lo que le falta y sus corredores, y se edita en una ventana con las pestañas *El grupo* y *Equipo*, sin listas desplegables.
- **Bases (paso 4):** la caja «Nueva base» pasa al inicio, la ventana tiene siempre el mismo tamaño y la pestaña *Equipo* son tarjetas por persona.
- **Pruebas:** `npm run check` completo (1285) y revisión en la vista de prueba a tamaño de computador y de celular. Sin migraciones. No probado con una cuenta real: guardar, subir fotos y asignar o quitar corredores y usuarios contra Supabase.

## Bases: la foto en la tarjeta y la edición en una ventana (2026-12-11)

- **Qué cambió (paso 4):** cada base es una tarjeta con la foto del lugar, lo que tiene y lo que le falta como marcas que se tocan, y el sello que imprime. *Editar base* abre una ventana con cuatro pestañas (El lugar, Preguntas, Mapa, Equipo) en vez de estirar la tarjeta en un formulario muy largo; los usuarios se asignan en una ventana, sin listas desplegables, y la lista aparte «El sello de cada base» desaparece porque el sello se elige en la tarjeta.
- **Detalle:** cerrar la ventana con cambios sin guardar pregunta antes, y Escape cierra solo la ventana de encima.
- **Pruebas:** `npm run check` completo (1285) y revisión en la vista de prueba a tamaño de computador y de celular. Sin migraciones. No probado con una cuenta real: guardar, subir foto, asignar usuario y cambiar sello contra Supabase.

## Cronograma desde la ronda 1 y rondas de descanso (2026-12-11)

- Las bases forman un círculo y de cada una salen dos grupos en sentidos contrarios: en Cruces se ordenan las bases, se elige la ronda 1 y la app escribe las demás (con bases impares nadie repite rival en la vuelta).
- Rondas de descanso (migración 0067): en todas las bases solo se juega la pregunta y con ese punto termina el cruce. La base, el corredor, En vivo, Puntajes y el CSV lo muestran.
- Las bases ahora se pueden reordenar (es el orden del círculo).
- La salida de cada base es una fila de tarjetas siempre visible, sin desplegables: grupos y bases se eligen en una ventana con su foto o sello.
- Se quitaron los avisos de Cruces: es una pantalla de preparación.
- Ya no se crea nada a mano en Cruces (ni cruce, ni ronda): todo sale de *armar rondas*. Salió la cifra de enfrentamientos posibles; la tarjeta de rondas tiene una casilla por ronda (cabe con 11 bases), los botones de llenar y borrar son nuevos y el recorrido se ve de un grupo a la vez.
- La carga desde un archivo tampoco trae cruces: salieron de las plantillas de Word y Excel y de la carrera de prueba. Un archivo viejo con esa hoja se carga igual, con un aviso de que se arman en el paso 5.

## Cruces: rondas como tableros y el recorrido de cada grupo (2026-12-10)

- Cada ronda ocupa su fila y cada cruce es una ficha: sello y nombre de la base, y los dos grupos con su foto frente a frente.
- Al armar un cruce avisa si alguno de los dos grupos ya pasó por esa base; al pie de la ronda se ve quién queda sin cruce y qué bases quedan libres.
- Sección nueva, «Recorrido de cada grupo»: dónde y contra quién juega en cada ronda, cuándo descansa y dónde repite base.
- La revisión de arriba pasó de una línea por grupo a una línea por tema, con los grupos nombrados.

## Pasaporte: cada grupo de carrera con su sello y su color (2026-12-10)

- En el paso 8 cada recuadro de grupo de carrera lleva el sello del grupo (el mismo de «Carreras y temáticas») en vez del birrete, y su color: el elegido por el coordi o, si no eligió, el del grupo.
- Se quitó la nota que explicaba quién es el coordi de cada grupo.

## Pasaporte: firma con el apodo, cinco grupos de carrera y «Palabras de … para …» (2026-12-10)

- La firma ya no es una foto: es el apodo de quien firma, en letra cursiva (Great Vibes, en la app y en el PDF). La general dice «Los coordis».
- Cada carta termina diciendo en nombre de quién se escribe («En representación del comité…», «…de la carrera…») o de qué es coordi quien la escribe.
- Los títulos dicen «Palabras de Fulano para tal» en vez de usar flechas.
- Grupos de carrera: un recuadro por cada grupo que exista (hoy cinco), sin juntar carreras; el doble programa no mete a nadie en un segundo grupo (0066). El coordi de un grupo es quien coordina un comité y estudia ahí.
- Bienvenida va en «Comités», como los demás.

## Pasaporte: una carta por coordi, grupos de carrera y firma subida (2026-12-10)

- Un comité con dos coordis tiene una carta de cada uno, y el comité le escribe a cada uno (migración 0065).
- Nueva sección: cada coordi con su grupo de carrera, en las dos direcciones. El grupo sale de lo que estudia cada quien.
- La carta general la firman todos los coordis: sus nombres los pone la base de datos y la firma es una genérica que dibuja la app.
- La firma de las demás se **sube** como imagen (ya no se dibuja) y, una vez subida, se reutiliza en las otras cartas de la misma persona.
- Bienvenida tiene su recuadro como los demás comités y el color de cada comité se marca más en recuadros y tarjetas.
- El botón de guardar de la ventana queda en su barra al pie (se cortaba contra el borde).

## Pasaporte: cartas con la firma de quien las escribió (2026-12-10)

- El paso 8 pasa de un formulario de cajas de texto a **cartas**: cada una dice de quién a quién va, quién la lee, su texto, su firma y su estado (firmada, sin firma, sin escribir).
- Cinco textos por inducción: coordis → inductores, quien coordina → su comité, **comité → quien lo coordina**, y los dos de Bienvenida con los neoinductores (migración 0064).
- Quien coordina escribe cada texto en el paso 8, elige a la persona autora y esa persona **firma en la pantalla** (o se sube una imagen de su firma).
- En el pasaporte y en el PDF cada texto tiene su propia hoja, completo, con la firma, el nombre y el papel de quien lo escribió.

## Usuarios: ventana de contraseñas, foto con recorte y sugeridos editables (2026-12-10)
- Los sugeridos ya no llevan el código de la carrera en el @ (con número solo si está tomado) y se pueden editar antes de crearlos.
- La foto se recorta en círculo (como en Inductores), también al crear el usuario. «Nuevo usuario» es un pase con la foto a un lado y los campos al otro.
- El rol se llama «base» (no «inductor de base»). La tarjeta del coordi sigue en la lista, como antes.
- Las contraseñas salen en una ventana que no se cierra sola y pregunta si no se copiaron.
- Al final, el camino a Grupos y Bases para corregir dónde está cada usuario.

## Usuarios: los sugeridos son por grupo y por base (2026-12-10)
- Un acceso por grupo y por base, con su mismo nombre; ya no salen de los inductores. No se sugiere el que ya tiene usuario (asignado o creado con su nombre).
- «Nuevo usuario» pasa arriba (campos en fila) y «Usuarios sugeridos» al final.

## Usuarios: pases de acceso y usuarios sugeridos (2026-12-10)
- Cada usuario es su pase (corredor, base o coordi); en rojo si no está en un grupo o base. El filtro pasa a botones.
- «Usuarios sugeridos»: uno por cada inductor ya puesto en un grupo o base (paso 6) y uno propio para el grupo o la base sin nadie; se crean de a uno o todos, quedan asignados y sus contraseñas se muestran juntas (copiar todo o descargar). El @ lleva el código de la carrera (`nombre.2710`) porque el pasaporte ya usa el @ sencillo. Lógica en `lib/userSuggestions.ts`.
- Ya no se puede crear otro coordi desde aquí. Texto de la explicación, el que escribió el coordi.

## Coordis y comités: tarjetas con cabecera de pase (2026-12-10)
- Cada comité lleva la cabecera en su color (logo con aro, nombre, frase y perforación), quien coordina en una casilla dorada, «Sin coordi» como un espacio punteado en rojo y, al pie, las caras de quienes están en el comité.

## Inductores: cada tarjeta es un pase de abordar (2026-12-10)
- Listos y pendientes usan el mismo pase que el anulado: cabecera con perforación y talón (sello verde si está listo; el número de lo que falta si está pendiente) y líneas del pasaporte al pie.
- «Les falta algo» pasa a llamarse «Pendientes»; lo que falta sale como etiquetas punteadas en rojo, igual que el grupo, la base o los comités sin elegir.

## Inductores: pase anulado y filtro de estado (2026-12-10)
- El deshabilitado es un pase de abordar anulado (talón, perforación, sello redondo «Deshabilitado», líneas del pasaporte); `VoidStamp`.
- Filtro «Estado»: Listos, Les falta algo, Deshabilitados (`readinessOf`); lo que falta se marca en rojo, no en ámbar. La caja de búsqueda baja a su propia línea cuando no cabe con los tres menús.
- El coordi de la carrera dice solo «Coordi de la carrera».
- En un grupo de tres se ven los tres nombres («con A, B y C»), ya no «y 1 más».

## Inductores: selector de grupo y base, comités y deshabilitados (2026-12-10)
- El grupo o la base se elige en una ventana (`PlacePicker`) con la foto de cada opción y quién está; ya no dice «sin nadie» ni hay texto debajo cuando no hay nadie.
- Comités: borde y halo del color del comité; quien lo coordina ve toda la casilla en dorado; cualquiera se puede quitar, también el último (la tarjeta avisa «Sin comité»). Se quitó el texto de ayuda.
- La tarjeta de un deshabilitado: rayada, con el sello «Deshabilitado» al centro y el botón «Habilitar».
- Ajuste: sin la × en los comités (se quita tocándolo otra vez); al pasar el mouse se tiñen con el color de su comité, no con el dorado de los botones (el coordinado sigue dorado). En casillas angostas el elegido muestra solo el nombre, para que no se corte.

## Inductores de la carrera, simplificada, y Pasaporte aparte (2026-12-10)
- Tarjetas con solo apodo y @: «Corre / En una base», grupo o base (cada opción dice quién está ya), un interruptor por comité con corona para quien lo coordina (varios de cada cosa, al menos un comité) y «Deshabilitar».
- Fuera: la explicación, el casillero «Coordina el comité», la cultura, la tarjeta «Agregar a esta carrera», «Quitar» y los ancestros. Los inductores activos entran solos al abrir la pantalla (`enroll_active_inductors`); quien no puede entrar sale nombrado en el resumen.
- Las palabras para los pasaportes pasan a un paso nuevo, **Pasaporte** (8); Usuarios queda de paso 9. Resumen y control avisa si faltan las palabras de los coordis.
- Migración **0063**: grupos de hasta tres, quien deja de ser coordi de la carrera vuelve a correr y la subtemática de cada inductor sigue a Temática.

## Coordis y comités: resumen general y coordis arriba (2026-12-10)
- El resumen es general: solo dos cifras (comités con coordi, inductores en comités); se quitó la del coordi de la carrera (es quien coordina el comité Carrera, y ese comité cuenta como cualquier otro). Completo dice «cada comité tiene al menos un coordi y todos los inductores están asignados al menos a un comité»; con fallas dice cuáles comités no tienen coordi y cuántos inductores faltan por asignar a un comité (`committeeIssues(shown, records)`, `withoutCommittee`; se quitaron `carreraCoordi` y la propiedad `coordinatorId` de la vista).
- En cada tarjeta el «Coordina» queda arriba; si otra tarjeta de la fila es más alta (varios coordis), el espacio en blanco queda abajo, antes del conteo de personas.
- En la ventana del logo, si un comité tiene dos coordis (o más) van uno al lado del otro, no uno debajo del otro (en pantallas muy angostas, menos de 420 px, vuelven a ir en fila).
- El texto de la tarjeta final: «En la pantalla de Inductores decides quién coordina cada comité y en qué comité va cada persona, corrígelo allá y vuelve a revisar aquí.»

## Coordis y comités: el enlace a Inductores, al final (2026-12-10)
- El botón «Cambiar en Inductores» ya no flota en el encabezado de los comités: queda al final de la pantalla, en una tarjeta como las de Sellos («¿Algún coordi está mal o alguien no está en su comité?», con el aviso de que eso se decide en Inductores y el botón «Ir a Inductores»). El botón «Arreglarlo en Inductores» del resumen se queda.

## Lo que se pone en Inductores se ve en Grupos y Bases (2026-12-09)
- **El problema:** en Inductores se dice quién es de qué base y de qué grupo (el registro del pasaporte), pero Bases y Grupos solo listaban las **cuentas** de Usuarios (`base_staff`, `team_runners`). Eran dos listas distintas y la persona elegida en Inductores nunca aparecía en la base, mientras el menú de asignar salía vacío porque las cuentas se crean al final (paso 8).
- **Ahora** la tarjeta de cada base y de cada grupo muestra a las personas que Inductores puso ahí (apodo y @, con un botón «Cambiar en Inductores»; la base las nombra también cerrada). Las cuentas quedaron aparte, con el nombre «Usuarios de la base» / «Corredores con cuenta», y cuando no hay ninguna libre el aviso manda a Usuarios (paso 8). Lo de «inductor» de las cuentas de base pasó a «usuario» en Bases (el chip, la cifra y el aviso) para que no se confundan con las personas.
- No cambió ninguna regla: las cuentas siguen siendo las que operan el día de la carrera y las que pide `event_problems`.

## Coordis y comités, afinado (2026-12-09)
- **Apodo, no nombre completo:** las personas salen con el apodo en negrilla y el @ debajo (el nombre completo solo si no tienen apodo). En la ventana del comité los integrantes van por apodo, en cajas del mismo tamaño, tres por fila sin importar lo largo que sea el apodo, y sin repetir a los coordis (ya salen arriba).
- **Solo la frase del comité:** se quitaron los textos «La bata de Homero», «La copa de Dionisio»… de las tarjetas y de la ventana; queda la frase de cada comité. La descripción de la ventana va justificada.
- **Sin apartado del coordi de la carrera:** solo queda el botón «Cambiar en Inductores» (en el encabezado de los comités). Si algo está mal (un comité sin coordi, el comité Carrera sin coordi o nadie en la carrera), el resumen trae un botón «Arreglarlo en Inductores».

## Coordis y comités: solo muestra, y el coordi de la carrera es el del comité Carrera (2026-12-09)
- **El coordi de la carrera ya no sale vacío.** Era un dato aparte, sin relación con el comité Carrera: aunque ese comité ya tuviera coordi, la tarjeta decía «Sin coordi». Ahora el coordi de la carrera es quien coordina el comité Carrera. La pantalla lo deriva de los registros, y la migración **0062** (pendiente de aplicar) mantiene sola la columna `events.coordinator_id`, el sello dorado y el papel `coordinator` del registro.
- **Quién coordina se dice en un solo lugar:** Inductores (comité de cada persona y «Coordina el comité»). La pantalla Coordis y comités ya no cambia nada: se quitaron los selectores de coordi, el del coordi de la carrera y el interruptor «Participa» (todos los comités participan; uno que no sea de la carrera solo aparece si ya tiene gente).
- **Los pasos 6 y 7 cambiaron de lugar:** primero Inductores (6) y después Coordis y comités (7), en el menú, en el tablero de Preparación y en los números de cada pantalla. Lo que falte del coordi de la carrera se manda al paso de Inductores.
- **Más claro y más bonito:** el nombre cambió a «Coordis y comités»; se quitó la tarjeta explicativa; hay espacio entre el resumen y los títulos; el coordi de la carrera va en su propia tarjeta dorada con un botón a Inductores; cada comité muestra a sus coordis con foto y nombre completo (antes eran fichas apretadas) y cuántas personas tiene.
- **El logo abre grande** en la misma ventana de los sellos: el logo del comité (dorado si tiene coordi), su frase, su descripción, quién lo coordina y la gente que tiene en la carrera.

## Usuarios más claros (2026-12-08)
- **Arriba, los usuarios y lo que falta** (el mismo resumen de los otros pasos): cuántos corredores e inductores de base hay, tres cifras (grupos con corredor, grupos con GPS, bases con inductor) y lo que falta, en rojo lo que impide habilitar la carrera (un grupo sin ningún corredor, alguien en dos grupos o en dos bases) y en ámbar lo recomendado (grupos sin corredor para el GPS, bases sin inductor, corredores sin grupo, inductores sin base, usuarios sin carrera).
- **Cada tarjeta dice dónde está esa persona** en la carrera: «Grupo Vikingos · lleva el GPS», «Base Atrio», o en ámbar «Sin grupo: asígnalo en Grupos». Sus botones dicen lo que hacen («Foto», «Contraseña») y la caneca para eliminar queda aparte.
- **«Nuevo usuario» es la última tarjeta** de la grilla (antes un formulario ancho arriba), con el @ sugerido desde el nombre y la contraseña para copiar; si algo falla, el error sale en la misma tarjeta.
- Los usuarios sin carrera asignada siguen aparte, ahora como tarjetas con «Asignar aquí».
- **De paso, en todos los pasos:** la línea de color de arriba del resumen (roja, ámbar o verde) no se veía porque el borde de las tarjetas del panel la tapaba; ahora se ve, igual que la de las tarjetas de inductores y usuarios y el borde punteado de las tarjetas para agregar.

## Inductores de la carrera más claros (2026-12-08)
- **Arriba, quiénes participan y lo que falta** (el mismo resumen de los otros pasos): cuántos inductores participan, tres cifras (corredores con grupo, grupos con sus 2 personas, bases con inductor) y en ámbar lo que conviene arreglar, con los nombres: activos que todavía no están, corredores sin grupo, grupos sin corredores o con una sola persona, bases sin inductor y las palabras de los coordis que faltan. Nada de esto impide habilitar la carrera. El botón «Sumar a los activos que faltan» quedó en el resumen.
- **Las palabras para los pasaportes van plegadas** bajo el resumen, con cuántas están escritas («1 de 7 escritas»); al abrirlas, una tarjeta por cada una (la de los coordis más ancha y cada comité con su logo y su color), en dos filas de cuatro.
- **Una tarjeta por persona, tres por fila**, en vez de una lista larga con todos los selectores en una sola línea: nombre, apodo, @ y carrera; qué hace en la carrera («Corredor de Vikingos», «Inductor de Atrio» o, en ámbar, «Corredor sin grupo»); los selectores con su nombre (rol, grupo o base, cultura, comité), los otros comités y abajo «Deshabilitar» y «Quitar». Quien está deshabilitado en la carrera se ve apagado.
- **«Agregar a esta carrera» es la última tarjeta** de la grilla, como en Grupos, Bases y Temática.
- La lista global de Inductores no cambió, salvo que su tarjeta de persona ya no carga los controles de una carrera. De paso, la ficha dorada de «coordina» de un comité extra se ve de nuevo dorada (el brillo de los botones la tapaba).

## Coordi y comités más claros (2026-12-08)
- **Arriba, cuántos comités participan y lo que falta** (el mismo resumen de los otros pasos): comités con coordi, inductores en comités y si la carrera tiene coordi; en ámbar lo que conviene arreglar (sin coordi de la carrera, comités que participan sin coordi, ningún inductor en la carrera todavía). Nada de esto impide habilitarla.
- **Una sola grilla, tres por fila:** el coordi de la carrera es la primera tarjeta (dorada, ámbar si falta), y antes estaba solo en una tarjeta ancha casi vacía. Después vienen los comités que participan y al final los que no.
- **Cada comité** dice sus coordis como fichas con la corona o «Sin coordi en esta carrera» en ámbar, y cuántas personas de la carrera están en él.
- En el celular cada tarjeta tiene su propia altura.

## Cruces más claros (2026-12-08)
- **Arriba, el cronograma y lo que hay que revisar** (el mismo resumen de los otros pasos): cuántos cruces en cuántas rondas, tres cifras (enfrentamientos posibles programados, grupos que juegan, rondas llenas) y la revisión de antes (quién no tiene cruces, quién descansa, quién repite base) en ámbar; en rojo si faltan grupos o bases para armarlos.
- **Todas las rondas a la vista**, tres por fila, en vez de una a la vez con el paginador: cada una dice cuántos cruces tiene de los que caben («2/3 cruces», borde verde cuando está llena y ámbar si no) y la que se está jugando lleva «En juego» y un borde dorado. Cada cruce ocupa menos: la etiqueta «Pendiente» ya no sale mientras no pasa nada.
- **«Agregar la ronda N» es la última tarjeta**, y «Borrar todos los cruces» quedó junto al título de las rondas.

## Bases más claras (2026-12-08)
- **Arriba, las bases y lo que les falta** (el mismo resumen de Temática y Grupos): cuántas hay, tres cifras (completas, con inductor, con sello propio) y lo que falta, en rojo lo que impide habilitar la carrera (sin foto del lugar, sin información, menos de 5 preguntas con su respuesta) y en ámbar lo recomendado (sin ubicación en el mapa, sin inductor, inductores de base sin base).
- **Cada tarjeta dice qué le falta** («Le falta: foto, preguntas» en vez de «Le falta algo»), su borde de arriba es rojo, ámbar o verde, y las fichas rojas son las que bloquean y las ámbar las recomendadas. Sigue abriéndose en su sitio, a lo ancho de la fila, para editarla.
- **La base nueva es la última tarjeta** de la grilla, como en Temática y Grupos.
- «Falta 1 pregunta» en singular (antes «Faltan 1 preguntas»).

## Grupos participantes más claros (2026-12-08)
- **Arriba, los grupos y lo que les falta:** cuántos hay, tres cifras (con foto, con corredor, corredores libres) y lo que falta con las mismas palabras que revisa la carrera al habilitarse: en rojo lo que impide habilitarla (menos de 2 grupos, un grupo sin foto o sin corredor) y en ámbar lo recomendado (un grupo sin quién transmita el GPS, corredores que no están en ningún grupo). Cuando no falta nada lo dice en verde.
- **Los grupos son tarjetas más compactas, tres por fila:** la foto arriba con «Cambiar foto» encima, el nombre, si está listo o qué le falta (con el borde de arriba verde o ámbar), y los corredores con su GPS. El corredor se agrega con un selector y un botón «+».
- **El grupo nuevo es la última tarjeta** de la grilla (nombre, foto y «Agregar grupo»), como en Temática.
- El resumen de arriba es el mismo en Temática y en Grupos (`step-hero`).

## Temática más clara (2026-12-08)
- **Arriba, la temática y lo que le falta:** el nombre (se edita ahí mismo), tres cifras (subtemáticas, grupos de carreras, cuántos tienen subtemática) y lo que falta: grupos sin subtemática, dos grupos con la misma, subtemáticas que nadie usa. Cuando no falta nada lo dice en verde.
- **Las subtemáticas son tarjetas** (tres por fila): su sello, su tinta y su borde con nombre («Tinta azul · borde runas», ya no «Tinta 1» ni «runes»), **los grupos de carreras que la usan** como fichas y los botones Quitar y Guardar. La última tarjeta agrega una nueva.
- **La subtemática de cada grupo de carreras** es una grilla: cada grupo con el sello de su subtemática y su selector; el que no tiene queda marcado en ámbar.
- Los sellos de las subtemáticas dicen el nombre de la temática (antes la clave interna, como «C2710»).

## Configuración sin espacios vacíos (2026-12-08)
- **Dos secciones a lo ancho** en vez de dos columnas: con muchos tramos, la columna de las alertas se alargaba y la de la carga quedaba con un hueco enorme.
- **Alertas de demora:** el tiempo general es una sola fila (qué es, los minutos y Guardar). Los tramos son una **grilla de casillas** que llena el ancho (tres por fila en un computador), con un resumen arriba («16 tramos · 6 con tiempo propio · 10 con el general») y los botones *Calcular con el mapa* y *Guardar tiempos* (este solo se enciende si cambiaste algo). Los tramos con tiempo propio llevan el borde dorado.
- **Cargar desde un archivo:** la explicación junto a «Elegir archivo», y las cuatro plantillas como fichas en una fila, cada una con lo que trae.

## Resumen y control: lo que falta, a la mano (2026-12-08)
- **Lo que le falta a la carrera va primero:** un anillo con cuántos de los 8 pasos están listos, un titular claro («4 cosas faltan para habilitarla», «Lista para habilitar») y lo que falta agrupado por el paso donde se arregla, con su número del menú, lo que bloquea en rojo, lo recomendado en ámbar y un enlace «Ir a …».
- **Lo recomendado suma lo que se trabajó:** temática propia, cruces armados, bases que imprimen el sello genérico, coordi de la carrera, inductores que participan, GPS de cada grupo, ubicación e inductores de cada base.
- **Los 8 pasos son fichas** con lo que tiene cada uno (la temática y sus subtemáticas, cuántas bases tienen sello propio, si hay coordi, cuántos inductores…) y su estado: listo, falta o revisar. El control de estado queda entre el tablero y los pasos.
- **El menú lateral ya no muestra la barra de desplazamiento gris:** se sigue desplazando, y sus bordes se desvanecen cuando hay más arriba o abajo.
- **Temática de la Carrera 2710:** ya tiene su propia copia de *Mitologías*. Salía como libre porque en producción faltaba la migración `0049` (su función `theme_template_user`); ya se volvió a correr y Mitologías sale usada por la Carrera 2710.

## Sellos sólidos, ventanas de sellos con su color y el menú de la cuenta (2026-12-08)
- **Todos los sellos son sólidos:** se quitó el efecto de tinta desgastada (los filtros de ruido de `Stamp`, `InkSeals` y `Seals`), en todas las pantallas y en el PDF.
- **Las ventanas de un sello se visten del sello:** la cabecera es una banda del color del sello (con trama fina y borde troquelado), el sello en grande se ve sobre una hoja rayada con un marco punteado de su color, y «Guardar sello» lleva ese color. En *Sellos → Bases*, editar uno de los 15 de la app que no se había tocado también abre con su color (antes salía dorada).
- **«Faltan sellos» ya no es un problema por sí solo:** los 15 son un máximo, no una meta (una carrera de 4 bases con 4 sellos está completa). El aviso sale solo cuando hay **bases sin sello propio**, y dice qué hacer: elegir uno de los que están sin usar (en las Bases de la carrera) o subir más. La tarjeta de cargados queda en verde cuando cada base tiene el suyo y dice cuántos caben. Lo mismo en el aviso del paso Bases.
- **La tarjeta de subir sello** se ve igual con los 15 cargados; solo deja de abrirse.
- **Un sello subido lleva una subtemática de SU carrera:** en la carrera de prueba salen las de Frutería, no las de Mitologías (migración `0061`, ya aplicada).
- **Los botones dicen «Editar»** (ya no «Editar el de 2710» ni «Editar el de siempre»).
- **El menú de la cuenta del coordi** es una tarjeta: cabecera azul de pase con la foto, el nombre, el @ y el rol, un selector *Claro / Oscuro* con las dos opciones a la vista y «Cerrar sesión» aparte.

## Todas las carreras, más limpia (2026-12-08)
- **La nueva carrera es la primera ficha de la grilla** (ya no una barra ancha con un botón solo): el código que tendrá, la temática libre y «Crear carrera 2730». Si no queda ninguna temática libre, la ficha lo explica y lleva a **crear una temática**.
- **Pases con menos texto:** el nombre, el estado (la de prueba con su chip «Permanente») y tres cifras, grupos, bases y cruces; sin las frases de qué permite cada estado (esas siguen en Resumen y control).
- **Finalizadas** termina con una tarjeta hacia el *Historial de resultados*; sin carreras finalizadas, esa tarjeta es su estado vacío.

## Los sellos de las bases: hasta 15 por carrera y el coordi elige el de cada base (2026-12-08)
- **Sellos → Bases solo carga y edita los sellos.** Cada carrera abre con dos tarjetas: **«N de 15 sellos cargados»** (con una barra de 15 y «Faltan X sellos» o «Están los 15») y **«M sellos en uso»** (cuántas bases los usan, cuántos sobran y cuántas bases imprimen el genérico). Debajo, los sellos: cada uno dice **qué base lo usa** o **«Sin usar»**, se edita (los 15 de la app, para esa carrera; los subidos, su imagen, nombre y color) y se ve en grande. Con 15 la tarjeta de subir queda apagada.
- **Dentro de la carrera, paso Bases:** *El sello de cada base* lista las bases con su sello y un selector con los sellos cargados; elegir uno que tiene otra base los **intercambia**, y «Genérico» la deja con un sello hecho con las iniciales de su nombre. Si quedan bases sin sello, un aviso arriba lleva a **cargar los sellos** en el taller.
- **Base sin sello:** imprime uno genérico (aro con sus iniciales y su nombre en la banda), en el pasaporte, en el radar y en todas las pantallas.
- **Migración `0060`** (pendiente de aplicar): `bases.seal_key`, `set_base_seal`, tope de 15 sellos, sin tope de bases, un sello en uso no se borra; cada base queda con el sello que ya mostraba y la carrera de prueba conserva sus cuatro dibujos como sellos propios.

## Tamaños fijos: el sello en grande y los nombres del historial de un comité (2026-12-08)
- **El sello en grande** abre siempre la misma ventana (el mismo alto y ancho, con o sin línea bajo el nombre): el sello se dibuja a un tamaño único y cabe en un recuadro fijo.
- **Historial por inducción de un comité:** las fichas de las personas miden lo mismo, tres por fila, sea cual sea el largo del apodo; un nombre largo se corta con «…» y se lee entero al pasar el mouse.
- **Historial vacío:** solo el icono y «Todavía no hay resultados guardados» (la explicación de arriba ya dice qué se guarda).

## Las explicaciones de las pantallas globales, más claras (2026-12-08)
- **Textos nuevos** (los del coordi, con la redacción pulida) en *¿Qué es una insignia?*, *¿Qué es una generación?*, *¿Qué es un comité?*, *¿Qué es un grupo de carreras?*, *¿Qué es una temática de inducción?* y *¿Qué es el historial de resultados?*: más cortos, sin listas de ejemplos que envejecen (los nombres de los comités, las culturas de Mitologías, los semestres).
- **Todas las carreras** ya no abre con *¿Qué es una carrera?*: va directo a crear una y a la lista.
- **Historial vacío:** en vez de una línea gris, un estado vacío con su icono, «Todavía no hay resultados guardados», qué se guarda y cuándo (al deshabilitar una carrera que ya tuvo puntos) y dónde ver mientras tanto los puntajes de la carrera en curso. En la vista previa, `/preview/historial?vacio`.
- Sin cambios de base de datos.

## El taller de sellos: filtro en su recuadro, sellos en grande y la inducción en vez de «de siempre» (2026-12-08)
- **Filtro de inducciones** en un recuadro propio bajo las pestañas (con su icono y la palabra *Inducción*), para que no se pierda entre las tarjetas. **Al pasar el mouse** la ficha entera se tiñe de dorado, con su número, y no solo el borde.
- **Ver un sello en grande:** tocar el sello de cualquier tarjeta (generaciones, grupos, comités, temática, subtemáticas, bases y sellos extra) lo abre en una ventana angosta (`SealCard` con `zoom`, `SealModal compact`) con solo el sello y su nombre: se sale con la X (o Escape, o tocando fuera), sin botones abajo ni notas como «Su logo de siempre» o «Entraron en 2610». En la tarjeta, un icono de ampliar aparece al pasar el mouse (siempre visible en el teléfono).
- **La inducción en vez de «de siempre»:** el sello de una subtemática de Mitologías lleva en su banda la inducción que lo usa (*2710*) en lugar de «DE SIEMPRE», y los botones dicen *Editar el de 2710* / *Volver al de 2710* (`resetQuestion` lo pregunta igual). Las generaciones y los comités, que son de todas las inducciones, siguen con *de siempre*.
- **Sellos extra de las bases:** el texto ahora es «Cada base imprime un sello único, si esta carrera necesita más súbelos aquí».
- **Cinco subtemáticas en la de prueba** (0059): una por grupo de carreras; se suma *Andinas* con su sello.

## La carrera de prueba ya no gasta lo de la carrera real (2026-12-08)
- **Su propio semestre y su temática** (0058): la carrera de prueba seguía en el semestre 2710 de la carrera real, así que usaba Mitologías, sus subtemáticas, sus sellos y veía a los inductores de ese semestre. Ahora está en el semestre **PRUEBA** con la temática inventada **«Frutería (prueba)»** (Tropicales, Cítricas, Frutos rojos y Silvestres).
- **Sellos y fotos propios** en `public/prueba/` (fuera del precaché del service worker): un dibujo para la temática, uno por subtemática y uno por base (faro, puesto de mercado, reloj de estación, catalejo), y fotos de los 7 grupos de frutas y las 4 bases con una etiqueta PRUEBA, para que nadie las confunda con las de verdad. Las fotos del campus quedan para la carrera real.
- **Ningún inductor real entra en la de prueba:** sumar inductores se rechaza y ningún pasaporte puede tener una inducción en su semestre; se prueba con los usuarios `prueba.*`.
- `scripts/seed-test-carrera.ts` exige la 0058 y carga las fotos y sellos de prueba (`testGroupPhoto`, `testBasePhoto`, `testBaseSeal` en `scripts/testCarreraData.ts`). La lista global de Inductores, sin semestre actual marcado, abre en el más nuevo con código (nunca en PRUEBA).
- **Migración 0058** aplicada el mismo día, y la carrera de prueba se volvió a cargar con `--yes --reset`.

## El taller de sellos, más limpio: filtro de inducciones y sellos extra de las bases (2026-12-08)
- **Filtro de inducciones** (Temática, Subtemáticas y Bases): en vez de un desplegable y una frase («Los sellos de las 2 inducciones, una debajo de la otra») son fichas: *Todas las inducciones* y una por carrera, cada una con cuántos sellos de la sección tiene; las finalizadas van punteadas.
- **Sin notas de más:** ya no se escriben «sello propio de esta carrera», «el sello de la temática Mitologías» ni «sello de Mitologías (el de esta carrera mientras no haga uno propio)» (`sealNote` devuelve vacío y la tarjeta no dibuja la línea), ni «El icono central de su insignia…» en cada grupo de carreras (la tarjeta del final lo explica).
- **Sellos extra para las bases** (`CustomSealsManager`): ya no están plegados tras un botón poco claro. Bajo las bases de cada carrera, una cabecera dice para qué son y cuántas bases caben (`capacityLine`, contando solo las bases de esa carrera), cada sello extra es una tarjeta como las demás y la última, *Subir un sello extra*, abre la ventana emergente con el mismo estudio del editor (imagen, nombre, cultura, qué es y color con `ColorField`).
- **Cancelar y la X** de las ventanas emergentes van en rojo.
- Sin cambios de base de datos.

## El taller de sellos: ventana emergente y la imagen que no cargaba (2026-12-08)
- **La imagen que se quedaba cargando:** la vista previa de una imagen recién elegida es una dirección `blob:` del navegador y `assetUrl` (`lib/seals.ts`) le anteponía `/sellos/` como a los dibujos de la app, así que nunca cargaba. Ahora una dirección completa (`https:`, `blob:`, `data:`, `/…`) se usa tal cual. Además el editor dice «Preparando la imagen…» mientras la convierte en tinta y, si el navegador no la puede leer (un HEIC, un archivo dañado), lo dice en vez de quedarse esperando.
- **El editor en una ventana emergente** (`SealModal`, dibujada sobre `<body>`): la cabeza siempre muestra para qué es el sello, su nombre y su línea (una generación: el semestre en que entraron), y se sale con la X, Escape, el fondo o **Cancelar** sin guardar nada. Ya no se abre debajo de la tarjeta.
- **Menos espacio vacío:** el sello ocupa la columna izquierda de arriba abajo, las formas van más juntas y el color y la imagen quedan lado a lado; los botones quedan fijos abajo. En el teléfono es una hoja desde abajo con el sello fijo arriba.
- **Volver al de siempre** (y quitar un sello o el logo de un comité) pide confirmación (`resetQuestion`).
- **Generaciones** de la más antigua a la más nueva (`byYear`, el mismo orden de Generaciones). El texto de *¿Qué es un sello?* es el que dio el coordi, sin la línea de reglas bajo las pestañas, y los enlaces del final de cada sección son una tarjeta con botones (`SealMore`).
- Sin cambios de base de datos.

## Los ocho pasos de una carrera, en el estilo de las pantallas globales (2026-11-30)
- **Todos los pasos** abren con el título y su «Paso n de 8» (`PageTitle`) y una **explicación** (`InfoBox`, como las de Administración global): *¿Qué se configura aquí?*, *¿Qué es la temática de una carrera?*, *¿Qué es un grupo participante?*, *¿Qué es una base?*, *¿Qué es un cruce?*, *¿Quién coordina y qué hacen los comités en una carrera?*, *¿Quiénes son los inductores de una carrera?* y *¿Qué es un usuario de la carrera?*. Los textos son un primer borrador para que la coordinación los ajuste.
- **1 · Configuración:** dos columnas con encabezados (*Cargar desde un archivo* y *Alertas de demora*, con el tiempo general y el de cada tramo).
- **2 · Temática:** la barra dorada para agregar una subtemática, las subtemáticas como tarjetas del mismo tamaño con botones de ícono (guardar y quitar) y la subtemática de cada grupo de carreras.
- **3 · Grupos participantes:** la barra dorada (nombre y foto) y una tarjeta por grupo con su foto, el nombre, los corredores (con el del GPS) y el botón de eliminar como ícono.
- **4 · Bases:** una tarjeta por base con su sello y su código de destino y, **cerrada**, las fichas de lo que tiene y lo que le falta (Foto, Información, Preguntas 4/5, Mapa, Inductor); al abrirla ocupa toda la fila y el formulario queda en recuadros (El lugar, Preguntas, Ubicación, Inductores).
- **5 · Cruces:** cada ronda es una tarjeta con sus cruces y el formulario para agregar uno; encabezados para la revisión del cronograma y las rondas.
- **6 · Coordi y comités:** el coordi de la carrera y los comités como las tarjetas de la pantalla de Comités (logo, interruptor «Participa en esta carrera» y su coordi), del mismo tamaño.
- **7 · Inductores:** la misma lista global, con su explicación propia dentro de la carrera.
- **8 · Usuarios:** una barra para crear un usuario en campos y cada usuario como una tarjeta (foto, @, rol, y los botones de foto, contraseña y eliminar como íconos).
- Sin cambios de lógica ni de base de datos: solo la forma. `SealCard` aprendió a mostrar una fila de fichas bajo el nombre (`extra`).

## Los hallazgos del agente de pruebas, corregidos (2026-11-30)
- La séptima ejecución de `carreapp-tester` pasó todo (1169 pruebas, las 9 roturas deliberadas detectadas, sin desbordes ni texto menor de 12 px) y dejó nueve puntos menores. Quedan corregidos:
- **Migración 0057** (aplicada): un nombre de generación no puede llevar «/», «,» ni «+» (la pantalla ya lo avisa antes y `rename_generation` lo dice con claridad); la **insignia general no se mueve** (ni clave ni grupo; antes se le podía cambiar la clave y borrarla); y la ruta de la imagen de un comité no lleva «..».
- **`careerId` con tildes descompuestas** (las que salen de un Excel de Mac): `shortCareer` normaliza antes de comparar. **`?generacion=Peluches`** con mayúscula ya encuentra a la generación (se lee por su clave).
- **Claves de comités:** dos nombres distintos que dan la misma clave (`Comité de Convivencia y Bienestar` / `… y Salud`, `Comité 2` / `Comité`) ya no chocan: el segundo recibe una letra más (`committeeKeyFor`); «Ya existe un comité con ese nombre» solo sale cuando el nombre de verdad se repite.
- **Pantallas:** el enlace de la cantidad de carreras de Insignias y los nombres de grupos y comités miden al menos 24 px de alto; *Agregar comité* y *Agregar grupo* dicen en pantalla (no solo en un texto emergente) que falta elegir el color; Sellos ya no muestra el color en bruto («· #8948d4»); se quitó la vista previa vieja `admin-generaciones`.
- **Docs:** `CLAUDE.md`, `Estado-y-pendientes.md`, `Modelo-de-datos.md` y `Roles-y-permisos.md` al día (cantidad de pruebas, migraciones hasta la 0057, comités, insignias, colores y `rename_generation()`).
- **Se deja como está:** un grupo o comité no puede volver a «sin color» desde la pantalla (el color de un grupo sin color es el de siempre; quien lo cambió elige otro). Y lo que el agente no pudo probar sin teléfonos o sin la base real: subir un logo de comité de punta a punta, el selector de color en iPhone y Android y las migraciones en un Supabase real.

## La Carrera de prueba viene cargada, sin mitología (2026-11-30)
- La carrera **PRUEBA** (la permanente) ya trae datos para probar sin configurar nada, **inventados a propósito y sin nada de mitología**: 7 grupos de frutas (Mangos, Fresas, Limones, Uvas, Piñas, Papayas y Cerezas; son 7 para que en cada ronda uno descanse), 4 bases (Faro, Mercado, Estación y Mirador) con su información, su ubicación y 5 preguntas con respuesta, 18 cruces en 6 rondas, los tiempos entre bases y 11 usuarios (`prueba.c1`…`prueba.c7`, un corredor por grupo y el del GPS, y `prueba.i1`…`prueba.i4`, un inductor por base). `event_problems` queda vacío: se puede **habilitar** de inmediato desde su Resumen y control.
- **Cómo:** `scripts/testCarreraData.ts` (los datos y sus funciones puras: los cruces salen del mismo generador de la pantalla de Cruces) y `scripts/seed-test-carrera.ts` (los escribe con la llave de servicio; `--dry`, `--yes` y `--reset`). Toca **solo** la carrera de prueba y se niega si está iniciada o terminada, o si ya tiene grupos sin `--reset`. Las contraseñas se generan al cargarla y van a un Excel fuera del repositorio. Se cargó el 2026-11-30.
- `tests/db/carrera-de-prueba.test.ts` escribe esos mismos datos en la base de pruebas bajo las reglas reales y comprueba que no falta nada, que se puede habilitar, que nadie se repite en los cruces y que no hay mitología.

## Todas las carreras y Historial de resultados, en el estilo de las demás (2026-11-30)
- **Todas las carreras:** abre con una explicación (*¿Qué es una carrera?*: la edición de la inducción de un semestre, su código, su configuración propia y los cinco estados por los que pasa), la **barra dorada** para crear una (la temática libre y *Nueva carrera (2730)*, como las de las otras pantallas) y dos secciones con su conteo, **En preparación y en curso** y **Finalizadas**, cada una con sus pases de abordar, ahora **del mismo tamaño**. La de prueba va primero, luego la más nueva. La pantalla es una vista pura (`CarrerasView`) para poder previsualizarla y probarla.
- **Historial de resultados:** abre con *¿Qué es el historial de resultados?* y cada carrera guardada es una **tarjeta** del mismo tamaño: su nombre, la inducción, la fecha y los cruces terminados; el **podio** de los tres primeros (el primero resaltado en dorado) y, si hay más grupos, el resto de la tabla; y, plegado, **cada punto ronda por ronda** como filas (la base, quién contra quién, la parte —barra, pregunta o minijuego— y el ganador en una ficha dorada, o «No se jugó»). La tabla se ordena por puntos. El botón de borrar es el de ícono de las otras pantallas y sigue preguntando antes.

## Editor de sellos rehecho, temáticas juntas y los enlaces de carreras que no encontraban a nadie (2026-11-30)
- **El editor de un sello** (`SealEditor`) es ahora un pequeño estudio: a la izquierda el sello grande sobre un fondo suave de su color («Así se verá el sello») y a la derecha sus tres decisiones en orden, cada una en su recuadro: **Forma** (las once formas dibujadas para elegir, ya no una lista desplegable), **Color** (el selector de color de las otras pantallas y ocho colores para empezar) e **Imagen** (subir, cambiar o quitar, con el interruptor de «dibujo claro sobre fondo oscuro» y el aviso de formato). Los botones van abajo; en el teléfono todo se apila.
- **Temática con todas las inducciones:** como hay una sola temática por carrera y un solo sello por temática, ya no salen una sección por carrera con una tarjeta cada una: se ven **todas juntas en una sola cuadrícula**, cada tarjeta con una línea que dice de qué carrera es (y si está finalizada). Al elegir una inducción se ve su sección como siempre.
- **Los enlaces a Inductores por carrera** (grupo de carreras, insignias) no encontraban a nadie en Sistemas, Industrial, Mecánica y Civil: el catálogo las llama «Sistemas», «Civil»…, pero los pasaportes más antiguos las guardan como «Ingeniería de Sistemas», «Ingeniería Civil»…, y salía una opción repetida con 0 personas. Ahora las carreras se comparan por lo que **son** (`careerId`: sin la palabra «Ingeniería», tildes ni mayúsculas): el filtro de Carrera de Inductores tiene una sola opción por carrera, con todas sus personas, y los enlaces la eligen bien.

## Sellos: el taller completo, con todas las inducciones por defecto (2026-11-30)
- **La pantalla de Sellos sigue el estilo de las demás:** abre con una explicación (*¿Qué es un sello?*), las **seis secciones como pestañas** (Generaciones, Grupos de carreras, Comités, Temática, Subtemáticas y Bases, cada una con cuántos tiene) y **una tarjeta por sello**, del mismo tamaño y con el color del sello en el hilo; la tarjeta que se abre ocupa toda la fila con su editor debajo (`SealCard`).
- **Inducción: «Todas las inducciones» por defecto.** En las secciones que pertenecen a una inducción (temática, subtemáticas y bases) ya no hace falta elegirla antes: se ven los sellos de **todas** las carreras, una debajo de la otra, cada una con su nombre, cuántos tiene y si está finalizada (solo lectura); los sellos propios de las bases de cada carrera están en un desplegable. El selector deja elegir una sola. Las secciones permanentes (generaciones, grupos y comités) no piden inducción.
- Los enlaces de otras pantallas (`/admin/sellos?kind=…&event=…&ref=…`) siguen abriendo el editor del sello que corresponde.

## Los nombres abren Inductores ya filtrado (2026-11-29)
- **El nombre de un grupo de carreras** (Carreras y temáticas, p. ej. *Tronicas*) abre **Inductores** con **todas las carreras del grupo** elegidas en el filtro de Carrera (se suman: sale quien sea de cualquiera de ellas); un grupo sin carreras es solo texto.
- **El nombre de una generación** (Generaciones) abre Inductores con el filtro de **Generación** elegido.
- **En Insignias**, debajo de cada insignia, **cada carrera** (la ficha) abre Inductores filtrado por esa carrera, y el conteo (*3 carreras*) lo abre con todas las del grupo.
- Cómo funciona: la dirección lleva los filtros (`/admin/inductores?carrera=…&carrera=…&generacion=<clave>`, `inductorsFilterLink` / `filtersFromParams` en `lib/inductors.ts`); Inductores los aplica al abrir, limpia la dirección y ofrece como ficha quitable una carrera elegida aunque todavía nadie la tenga. Quitar los filtros o buscar a alguien funciona como siempre.

## Color del grupo, bandera en la insignia general y una explicación en cada pantalla global (2026-11-29)
- **El color de un grupo de carreras se elige** en Carreras y temáticas, como el de los comités: la barra de *Agregar grupo* trae un selector de color que empieza vacío (el botón espera a que se elija) y el lápiz de cada grupo cambia su nombre y su color. Se guarda en `career_groups.color` (migración **0056**, aplicada) y se ve en la tarjeta del grupo, en la de Insignias y en su sello de Sellos. Un grupo sin color conserva el que tenía. El selector es ahora un componente compartido (`ColorPick`).
- **La insignia general lleva los colores de la bandera de la Universidad**: el hilo de su tarjeta es amarillo, blanco y azul (`--puj-yellow`, `--puj-white`, `--puj-blue`).
- **Una explicación al inicio de cada pantalla global**, como la de Inductores (`InfoBox`, una tarjeta cerrada con una pregunta que se abre): *¿Qué es un grupo de carreras?* y *¿Qué es una temática de inducción?* (una en cada pestaña de Carreras y temáticas; los grupos cubren todas las carreras de ingeniería y cada carrera está en uno solo), *¿Qué es una generación?*, *¿Qué es un comité?* y *¿Qué es una insignia?*, que cuenta por qué se representa con la **Cruz San Pedro Claver**: la distinción de la Javeriana que honra el servicio a los demás, con sus ocho brazos abiertos como un sol que se reparte y la cinta con los colores de la bandera (el mismo texto que ya dice el pasaporte). Los textos son un primer borrador para que la coordinación los ajuste.

## Insignias: una por grupo y la general, tres por fila; la imagen va dentro de la medalla (2026-11-29)
- **La pantalla de Insignias** sigue la estética de las demás: tarjetas del mismo tamaño, **tres por fila** (la general y una por cada grupo de carreras: con cinco grupos son seis, dos filas), cada una con el color de su grupo en el hilo de arriba, su medalla, cuántas carreras tiene y las carreras en fichas. Sin texto explicativo arriba. Ya no se crean a mano ni se activan o desactivan: **una insignia aparece sola cuando se crea un grupo** (en Carreras y temáticas), sigue el nombre del grupo y se va con él; la **general** siempre está (migración **0055**, aplicada). El nombre es el del grupo.
- **La imagen se sube en la propia tarjeta** (*Subir imagen* / *Cambiar imagen*, PNG, JPG o WebP de hasta 2 MB; el botón de la flecha vuelve al dibujo de siempre). No hay apartado de insignias en el taller de Sellos.
- **La imagen es el logo de la medalla:** al subir una imagen se dibuja la **medalla de la Javeriana** (la Cruz San Pedro Claver, con la cinta y el nombre del grupo grabado en el aro) con esa imagen en el centro del esmalte, en lugar del dibujo de la carrera (`MedallaBadge`, `picture`). Antes la imagen se mostraba suelta. Hasta que haya una, las cinco insignias de siempre conservan su dibujo y un grupo nuevo muestra su inicial. La misma imagen se ve en la medalla del pasaporte y en su PDF (`lib/badgePictures.ts`, leída con el catálogo; el PDF la incrusta).
- Se corrigió de paso `useCatalogVersion`, que no tenía instantánea para el render de servidor: el PDF dibuja sus páginas así y una pieza que usa el catálogo lo habría roto.

## El nombre del logo va de la mano con el del comité; textos de Generaciones (2026-11-29)
- **Renombrar un comité cambia también su logo.** Los seis logos traen el nombre dibujado dentro del archivo, por eso al llamar «Chalecomite» al comité de Bienvenida el logo seguía diciendo BIENVENIDA. Ahora `scripts/tint-committee-logos.ts` hace de cada uno de los tres logos una copia **sin el nombre** (`<comité>-sin-nombre.svg`, `-color-sin-nombre.svg`, `-blanco-sin-nombre.svg`) y, cuando el nombre del comité ya no es el del archivo (`fileNameMatches`), `CommitteeLogo` y el PDF dibujan esa copia con el **nombre del comité escrito encima**, sobre el mismo arco y con el mismo estilo que los logos hechos con una imagen. Mientras el nombre no cambie se usa el archivo de siempre. Los logos hechos con una imagen en *Sellos → Comités* ya llevaban el nombre del comité.
- **Generaciones:** «Entró en» pasó a **«Entraron en»** (la etiqueta de cada tarjeta y el campo del semestre) y el campo de la barra para agregar dice **«Nombre de la nueva generación»**.

## Generaciones: el nombre se puede cambiar (2026-11-29)
- Al **editar** una generación ahora se cambia también su **nombre** (además del semestre). El cambio llega a todos: la función `rename_generation` (migración **0054**, aplicada) cambia el nombre y la clave en el catálogo y el nombre que guarda cada persona de esa generación, sin tocar sus otras generaciones; el sello, el semestre y el orden se conservan. Antes el nombre era fijo.

## Generaciones: por año, sin el estado del sello y con una sola línea (2026-11-29)
- **Se quitó «Sello de siempre / editado / sin sello»**: el sello de una generación es el que todos ven, y si mañana se cambia en el taller de Sellos se actualiza para todos, así que ese dato no hace falta. Una generación sin sello sigue mostrando un aro con su inicial.
- **Ordenadas por año**, de la más antigua a la más reciente según el semestre en que entró (2510, 2610, 2630, 2710…); las que no tienen semestre van al final.
- **Más bonitas:** el semestre es la etiqueta de la tarjeta (*Entró en* **2610**, en el color de su sello), el sello va sobre un disco suave de su color y los miembros quedaron bajo **una sola línea** (antes la cabecera y la sección de miembros dibujaban cada una la suya).

## Generaciones: la pantalla como las demás, con sus miembros (2026-11-29)
- **Tarjetas** como las de Comités y Carreras y temáticas: una por generación, todas del mismo tamaño, con su sello, el semestre en que entró (*Entró en 2610*), el estado del sello (de siempre / editado / sin sello, con un aro con su inicial cuando no tiene) y el color de su sello en el hilo de arriba. Una barra dorada arriba agrega una generación nueva (nombre y semestre).
- **Botones** de ícono como en Comités: editar el semestre (en la misma tarjeta, con guardar y cancelar), el sello (lleva al taller de Sellos) y eliminar, que queda deshabilitado mientras haya miembros y pregunta antes (*¿Eliminar la generación Nombre?*). Se quitó el campo suelto «Entró en» que guardaba al salir de la casilla.
- **Miembros:** cada tarjeta abre la lista de sus miembros por apodo (quien está en dos generaciones sale en ambas), y cada ficha es un enlace que abre **Inductores** mostrando solo a esa persona.

## Sellos de comités: se sube solo la imagen y salen los tres logos; las personas del historial abren su perfil (2026-11-29)
- **Taller de sellos → Comités** (`/admin/sellos?kind=committee`): para cada comité se **sube solo la imagen**. El círculo, los aros, las estrellas y el nombre ya están definidos (la plantilla de los seis logos), así todos siguen la misma dinámica (`lib/committeeLogo.ts`, `committeeLogoSvg`). De la imagen salen solos los **tres logos**: dorado sobre negro (quien coordina), de color sobre negro y de color sobre blanco; el editor (`CommitteeLogoEditor`) los muestra antes de guardar. La imagen se convierte en tinta (blanca sobre transparente, `pictureToInk`): un dibujo claro sobre fondo oscuro se detecta solo y hay una casilla para corregirlo; el SVG también se acepta. Se guarda en `committees.logo_path` (migración **0053**, aplicada). Funciona con cualquier comité: en los seis reemplaza al logo de siempre (y *Volver al de siempre* lo regresa); uno nuevo deja de ser un aro con su inicial.
- Los logos hechos con imagen se dibujan al momento (`CommitteeLogo`, también en el PDF, donde la imagen va dentro del SVG); los seis siguen con sus archivos de `public/comites` mientras no se suba una imagen. El color sigue saliendo de *Comités*.
- **Historial por inducción:** cada ficha de una persona es un enlace: lleva a **Inductores** (`/admin/inductores?persona=<id>`), que muestra solo a esa persona, con el botón *Ver todos los inductores* para volver a la lista.

## Comités: avisos más claros, color editable en todos y tarjetas del mismo tamaño (2026-11-29)
- **Ventanas emergentes:** *¿Deshabilitar el comité de Nombre?* («Deja de ofrecerse al registrar inductores y al armar una carrera, los pasaportes que ya tienen el comité lo conservan.»); **habilitar** también pregunta (*¿Habilitar el comité de Nombre?*, «Vuelve a ofrecerse…»); *¿Eliminar el comité de Nombre?* («Sale del catálogo y de las carreras donde participaba, borrando toda su información. No se puede deshacer.»).
- **El color se puede editar en todos los comités**, también en los seis que traen logo: el selector arranca en el color que tienen hoy (el de su logo) y, si se cambia, se guarda en `committees.color` y pasa a la tarjeta y al nombre en el PDF. El dibujo del logo no cambia de color: es un archivo.
- **Historial por inducción:** el año, la temática y los apodos van todos en la tipografía de la app (antes el año era monoespaciado y se veía distinto). Cada inducción es una fila con el año y la temática en una línea (y cuántas personas a la derecha) y debajo las fichas: quien coordinó en dorado, luego los miembros.
- **Tarjetas del mismo tamaño** en Comités (en reposo todas iguales; con un historial abierto solo crecen las de su fila), en los grupos de Carreras y en las temáticas: el formulario para agregar una carrera queda siempre abajo.

## Comités: color libre, «Habilitado» y el historial por apodos (2026-11-29)
- **Color libre al agregar un comité:** ya no hay cinco tintas fijas ni una elegida de antemano. Un selector de color (la rueda del navegador, `ColorPick`) empieza vacío («Elegir color»), el botón *Agregar comité* espera a que se elija y la tarjeta nueva toma ese color. Se guarda en `committees.color` (migración **0052**, pendiente de aplicar a mano) y lo usan la tarjeta, el aro con la inicial de un comité sin logo y el nombre en el PDF. Los seis comités con logo siguen con el color de su logo; al editar un comité sin logo también se puede cambiar su color.
- **«Habilitado» / «Deshabilitado»** en lugar de «Se ofrece» / «Fuera de la oferta»: lo mismo en los botones y en la confirmación (*Deshabilitar*).
- **Historial por inducción más claro:** muestra los **apodos** (la persona sin apodo sale con su primer nombre) y no los nombres completos. Cada inducción es una fila: el código y la temática a la izquierda, con cuántas personas hubo, y a la derecha **fichas**: quien coordinó, primero y en dorado con una corona; luego los miembros, en fichas sencillas. Sin coordi sale una ficha punteada que lo dice. Sin las frases «Coordi» y «Miembros · n».

## Conzumo en vino y la versión dorada solo sobre negro (2026-11-29)
- **Conzumo pasa al vino** (`#ad3156`, la opción J de la galería): casa con «la copa de Dionisio». Cambia en el logo (`TINTS.conzumo`), en `--committee-conzumo` (su tarjeta en Comités) y en el PDF (`COMMITTEE_HEX`). Sustituye al verde de las entradas siguientes.
- **Se quita la versión blanca y dorada** de cada logo (`-blanco-dorado.svg`, borrados; el script ya no los genera). Quien coordina un comité **siempre** ve el logo negro con dorado (`<comité>.svg`), también en el tema claro y en el PDF; `logoUrl(clave, true, …)` ignora el fondo. Los demás siguen con el de color sobre blanco (tema claro y PDF) o sobre negro (tema oscuro).

## Bienvenida pasa al azul pervinca (2026-11-29)
- La coordinación vio siete opciones de azul para Bienvenida y eligió la F: **`#6c98e3`**, un azul pervinca claro. Cambia en el logo (`TINTS.bienvenida`, las tres copias de color se regeneran con `scripts/tint-committee-logos.ts`), en la variable `--committee-bienvenida` (tema claro y oscuro, es el color de su tarjeta en Comités) y en el PDF, donde el nombre va un poco más profundo (`#5580d6`) para leerse sobre el papel. Sustituye al `#b4e2f9` de la entrada siguiente.

## Cuatro versiones de cada logo y el color de cada comité (2026-11-29)
- **Cuatro versiones por comité** (`public/comites`, las genera `npx tsx scripts/tint-committee-logos.ts`): fondo **negro dorado** (`<comité>.svg`, el dibujo de la coordinación), fondo **negro de color** (`-color`), fondo **blanco de color** (`-blanco`) y fondo **blanco dorado** (`-blanco-dorado`). En las de fondo blanco se invierte la luminosidad (los brillos del logo negro pasan a ser la tinta) y el disco queda blanco; la máscara que difumina el dibujo contra el nombre no se invierte.
- **Cuál se usa:** `logoUrl(clave, dorado, fondo)`. `CommitteeLogo` toma el fondo blanco en el tema claro y el negro en el oscuro (o el que se le pida); el PDF del pasaporte usa siempre las de fondo blanco porque el papel es claro.
- **El color de cada comité coincide en todas partes:** Meraki morado, Carrera rojo, Conzumo verde, Caos naranja, Clausura azul oscuro y Bienvenida el azul claro que eligió la coordinación (`#b4e2f9`, tomado de su muestra). Están como variables `--committee-<comité>` (tema claro y oscuro) y son el color de la tarjeta de cada comité en Comités (`committeeAccent`); en el PDF el nombre de cada comité lleva su color, un poco más profundo en Bienvenida para que se lea sobre el papel (`COMMITTEE_HEX`). Un comité sin logo conserva la tinta que se le dio.
- Se pasó el logo de Bienvenida a ese azul con una curva que aclara los tonos medios y altos (`gamma`) sin aclarar los negros del disco.

## Los logos finales de los comités: uno solo para siempre, dorado para quien coordina (2026-11-29)
- **Decisión:** hacer un sello de cada comité por inducción era demasiado complejo. Cada comité tiene **un logo para siempre**, los seis dibujados por la coordinación (`public/comites/<comité>.svg`, 1000×1000, anillos, círculo interior y el nombre en el mismo formato). Se acabaron los sellos por inducción, los dibujos por temática y la sección de comités del taller de Sellos.
- **Dorado o de color:** el logo **dorado** es para quien **coordina** el comité (`committee_lead` / `extra_leads`); todos los demás lo ven **del color del comité**: Meraki morado, Carrera rojo, Caos naranja, Clausura azul oscuro, Bienvenida azul claro y Conzumo verde (el paño del casino). Las copias de color (`<comité>-color.svg`) las hace `npx tsx scripts/tint-committee-logos.ts` moviendo el dorado, los cafés y los negros cálidos al tono del comité y dejando la luminosidad (solo cambian los colores; una prueba lo verifica).
- **Dónde se ven:** el apartado general del pasaporte con todos los comités (logo de color, frase y descripción), la página «Tu comité» de cada inducción (dorado si lo coordinas, de color si no), el PDF del pasaporte (`loadLogos` los baja como data URL y `logoImage` los pone en la página), las tarjetas de Comités y la pantalla «Coordi y comités» de cada carrera. Un comité nuevo sin logo muestra un anillo con su inicial.
- **Qué se quitó:** `CommitteeSeal`, `CommitteeSymbol`, las secciones «Comités» y «Comités (general)» del taller, la tarjeta de sellos de los comités de cada carrera y el sello por inducción del historial. La tabla `event_seals` sigue aceptando el tipo `committee` (no hizo falta migración) pero la app ya no lo usa.
- **Los logos pesan 0.1 a 0.5 MB cada uno:** el service worker no los precarga (`globIgnores`); cargan cuando una pantalla los muestra.

## Los comités en el pasaporte: parte general, símbolos y lo de Mitologías (2026-11-28, migración 0051, aplicada)
- **Parte general del pasaporte:** después de la página de identidad hay tres páginas «Los comités · Quiénes son», dos comités por página, con su **símbolo general**, su **frase general** y su **descripción** (en pantalla y en el PDF). Es lo mismo para todas las inducciones; el sello de cada inducción, en su temática, sigue en las páginas de esa inducción.
- **Símbolos, no sellos** (`CommitteeSymbol`): un dibujo en una tinta, sin anillo ni letras: Meraki la mariposa, Carrera una ruta que termina en una bandera, Conzumo una copa y un dado, Clausura un saco en su perchero y Caos una red de personas alrededor de una. **Bienvenida** queda pendiente: un anillo de guiones con su inicial hasta que se haga.
- **Textos** (migración 0051: `committees.description` y `general_phrase`): descripciones de los seis comités con lo que contaste; la frase general de Meraki es la de siempre y las de Carrera («Conocer la universidad compitiendo»), Conzumo («La decisión siempre es tuya»), Clausura («Cerrar una etapa con el corazón») y Caos («Nadie camina solo») son propuestas que se cambian en Comités; la de Bienvenida está pendiente. La frase anterior (`tagline`) es la de Mitologías y sigue en sus sellos.
- **Comités (admin):** sin el total de personas (cambian de comité entre inducciones); cada comité abre su **historial por inducción**: el sello de esa inducción, la temática, quién coordinó y quiénes fueron miembros. Editar cambia nombre, frase general y descripción.
- **Lo de Mitologías es de la inducción 2710:** `usesMythology()` (carreras cuya temática se copió de Mitologías) decide si se usan los dibujos de siempre (los 15 sellos de bases, las culturas, los comités y la temática). Una carrera de otra temática muestra, para los comités, el símbolo general dentro del anillo hasta que haga su sello en el taller. Se hizo el **sello de la temática Mitologías** (`MythologySeal`: anillo con su nombre y una estrella de cinco puntas, una por cultura) y se muestra en Carreras y temáticas, en el taller y en la temática de la carrera. Las notas del taller dicen «sello de Mitologías» o «todavía no tiene sello propio».

## Comités: la pantalla rehecha, eliminar y sellos por inducción (2026-11-28, migración 0050, aplicada)
- **Diseño** como Carreras y temáticas: barra dorada arriba para agregar un comité (nombre, frase y una de las cinco tintas), tarjetas con el hilo de la tinta de cada comité, su sello general, si se ofrece o no, cuántas personas lo tienen y los iconos Editar, Quitar de la oferta / Volver a ofrecer y Eliminar. Editar usa el visto dorado y la cruz roja pequeños (`EditButtons`, compartidos con Carreras y temáticas).
- **Eliminar:** un comité sin nadie en sus pasaportes se elimina de verdad (con su asignación a las carreras, sus sellos y sus palabras por inducción); uno que alguien tiene solo se puede quitar de la oferta (la base de datos lo exige, 0050).
- **Sellos:** aquí no se hace ninguno. Cada comité muestra su **sello general** (el de siempre) y, debajo, el **sello de cada inducción** donde participa (el que esa carrera le hizo en el taller; en tenue si todavía usa el general), con un enlace al taller. En Sellos hay una sección nueva, **Comités (general)**, como la de los grupos de carreras.

## El color de un grupo sigue a su insignia, no a su nombre (2026-11-28, sin migración)
- Los colores no coincidían porque el coordi renombró los grupos (Sisthermosos, Indusplay, Biosecz, Chillvil…) y el color se buscaba por el nombre. Ahora lo da la **insignia** del grupo (su clave se queda al renombrar), y solo si no tiene insignia se usa el nombre; un grupo nuevo toma morado, turquesa o rosa (`lib/groupTone.ts`, con prueba).

## El sello de cada grupo de carreras (2026-11-27, sin migración)
- **En lugar de la medalla**, cada grupo muestra su **sello**: el dibujo del centro de su insignia (la laptop de Sistemas, el puente de Civil, el chip de Tronicas, el brazo robótico de Industrial, la plantita de Biomec) impreso en UNA tinta, la del grupo, dentro de un doble anillo (`GroupSeal`; el dibujo se vuelve tinta con una máscara de luminosidad). Si la insignia del grupo tiene una imagen subida, se ve esa dentro del anillo; un grupo sin insignia conserva su inicial.
- **Sellos → Grupos de carreras:** un apartado nuevo en el taller (global, vale para todas las inducciones) muestra el sello de cada grupo; sale de la insignia (Insignias) y del color del grupo (Carreras y temáticas), por eso aquí solo se ve.
- **Colores corregidos** (muy parecidos entre sí el rojo, el naranja y el amarillo): ahora son vivos y bien separados, en claro y en oscuro: Tronicas rojo, Sistemas naranja, Industrial amarillo, Biomec verde y Civil azul (`lib/groupTone.ts`, tokens `--tone-*`).

## Carreras y temáticas: medalla, colores y sello de la temática (2026-11-27, sin migración)
- **Cada grupo de carreras** muestra su insignia (la cruz de San Pedro Claver, solo el disco, sin la cinta; la imagen subida en Insignias si la hay) en lugar de la inicial. Un grupo nuevo conserva su inicial hasta que se hace su insignia.
- **Colores fijos:** Sistemas naranja, Biomec verde, Tronicas rojo, Industrial amarillo y Civil azul (hilo de la tarjeta, borde de cada carrera); los grupos que lleguen toman morado, turquesa y rosa por turnos. Los colores son tokens (`--tone-*`) definidos en claro y oscuro.
- **Sin el brillo difuminado** en las esquinas de las tarjetas.
- **Cada temática** muestra al lado el sello que la carrera que la usa le hizo en el taller (`loadTemplates` lo busca: la copia de la plantilla, su carrera y su sello de tipo temática); mientras no exista, su inicial.
- **Recuerdos (pendiente, se hace dentro de cada carrera):** por temática habrá un apartado para subir, al finalizar la inducción, una foto de todos los inductores de ingeniería y una por grupo de carreras; luego saldrán en un álbum del pasaporte. No se necesitan para iniciar la carrera.

## Carreras y temáticas, segunda vuelta (2026-11-26, migración 0049, aplicada)
- **Una temática se usa una sola vez** (migración 0049): al crear una carrera solo se ofrecen las temáticas libres y la base de datos rechaza una ya tomada; la lista de Temáticas dice «Libre» o «En uso · Carrera 2710». Una carrera tiene una sola temática propia.
- **Diseño:** cada grupo y cada temática lleva una de las cinco tintas de los sellos (hilo de color arriba, sello redondo con la inicial o el icono, renglones con su borde y un brillo suave); crear un grupo o una temática va arriba, en una barra dorada; editar, mover y eliminar son iconos y guardar/cancelar son dos botones pequeños (visto dorado y cruz roja); sin el recuadro de la brújula y sin el ejemplo de Harry Potter.

## Carreras y temáticas (2026-11-26, migración 0048, aplicada)
- **La pantalla** «Grupos organizativos» pasa a llamarse **Carreras y temáticas** y se rehízo con el estilo de Inductores (pestañas que se iluminan en amarillo, tarjetas con hilo dorado, botones de cancelar en rojo). Dos vistas: **Carreras** (las carreras de ingeniería en sus cinco grupos; cada una pertenece a un solo grupo y se puede editar el nombre, mover de grupo, quitar o agregar una nueva; los grupos se pueden renombrar, agregar y borrar si están vacíos) y **Temáticas** (solo nombres: agregar, renombrar y borrar; dice cuántas carreras se crearon con cada una).
- **Sin sellos ni culturas en el catálogo:** las subtemáticas de cada grupo y sus sellos se arman dentro de la carrera (Preparación → Temática). Una plantilla que ya traía culturas (Mitologías) las sigue copiando a cada carrera nueva como punto de partida; una temática nueva empieza sin ninguna, y la pantalla de Temática de la carrera lo explica.
- **Crear una carrera** muestra siempre la lista de temáticas (antes solo si había más de una) y el aviso de confirmación dice cuál se eligió; sin temáticas, el botón se desactiva y manda a agregar una.
- **Cambiar el nombre de una carrera** (migración 0048, `rename_career`) lo cambia también en los inductores que la tienen como carrera u otra carrera y en sus participaciones.

## Retoques del cumpleaños y de las etiquetas (2026-11-26, sin migración)
- **Plantilla:** ya no trae la columna «Inducciones previas» (el Excel sigue leyéndola si alguien la agrega). El campo del editor y el de la carga masiva se llaman solo «Inducciones».
- **Etiquetas de ancestro y deshabilitado:** estaban pegadas al apodo porque una regla antigua de `.list li > .grow > strong` (`display: block`) le ganaba a la del renglón y el espacio nunca se aplicaba. Ahora el nombre con su apodo va en un grupo y la etiqueta queda separada. El texto del deshabilitado es «Perfil deshabilitado: solo se puede ver.»
- **Código (cumple):** en el registro ya no se muestra el `PUJ-DDMMAAAA` bajo la caja (en Editar perfil sí). En el celular el cuadro de fecha se ajusta al ancho de su columna.

## El cumpleaños del pasaporte y los ajustes de formularios (2026-11-26, migración 0047, aplicada)
- **Cumpleaños:** `passports.birth_date`. El número del pasaporte pasa a ser `PUJ-DDMMAAAA` con esa fecha (sin fecha conserva el de antes) y la página de identidad (en pantalla y en el PDF) muestra la **Edad**; en Inductores no se muestra la edad. Se escribe en un campo «Código (cumple)» del registro, de Editar perfil y de la carga masiva (columna «Cumpleaños», acepta 15/03/2005, 2005-03-15 y celdas de fecha de Excel).
- **Editar perfil**, en cuatro filas: nombre | inducciones que ya llevaba; generación | código (cumple); usuario | apodo; carrera | otra carrera. **Registrar inductor**, en tres: nombre | generación | código (cumple); usuario | apodo; carrera | otra carrera.
- **Ancestro:** el texto queda «Gracias por todo lo que diste a la inducción, este perfil queda solo para visualizarse.» con un detalle dorado más fino (borde y degradado suaves, la pluma en un aro dorado y un rombo al final), y la etiqueta «Ancestro» ya no queda pegada al nombre.

## Ancestros y deshabilitados solo para verse, editor más compacto y barra lateral estable (2026-11-26, sin migración)
- **Ancestros y deshabilitados:** ya no se pueden editar (no hay «Editar perfil»; se reactivan primero). El ancestro lleva un detalle suave: foto con aro dorado y en gris, y una nota con hilo dorado y una pluma («Gracias por todo lo que dio a la inducción»). El deshabilitado, una nota gris con candado.
- **Editar perfil:** el nombre completo, la generación y las inducciones que ya llevaba comparten una sola línea (en el celular van una debajo de otra).
- **Barra lateral al abrir una ventana:** al bloquear el scroll también se bloqueaba el `<body>`, que dejaba de ser el scroll de la ventana y la barra lateral fija (sticky) se iba hacia arriba con la página; además la barra de scroll desaparecía y el contenido se ensanchaba. Ahora en computador solo se bloquea el `<html>` y se conserva el lugar de la barra de scroll (`scrollbar-gutter`); el `<body>` se bloquea solo en el celular.

## Retoques de Inductores en el celular (2026-11-26, sin migración)
- **Celular:** la canción larga ya no desborda la tarjeta (se corta con «…»); no se puede alejar con los dedos (el zoom hacia afuera desacomodaba las pantallas).
- **Textos:** pistas de los botones «Ancestro», «Nueva contraseña» y «Deshabilitar»; mensajes más cortos al marcar ancestro (con el apodo y la fecha), deshabilitar, retirar y sin mensaje al cambiar la contraseña; el recuadro de la foto sin la explicación.
- **Registro:** el formulario de un inductor nuevo ya no pregunta las inducciones que ya lleva (empieza en 0); se sigue pudiendo cambiar en Editar perfil y en la carga masiva.
- **Botones que abortan** (Cancelar del editor, de la foto y de la carga masiva, Parar, Cerrar de las credenciales): en rojo como el de la ubicación de la base. La tarjeta de la contraseña nueva ya no se pega a los botones de registrar.

## Pulido de Inductores: título, botones, filtro de generación y encuadre de la foto (2026-11-26, sin migración)
- **«¿Qué es un inductor?»:** el título usa la tipografía de los demás títulos de tarjeta (condensada, grande) con un icono dorado en vez de la insignia «?».
- **Registrar inductor/a nuevo / Carga masiva:** el que está abierto se ilumina en amarillo, como los botones principales.
- **Filtro de generación:** se llamaba «Inducción» y filtraba por el semestre de ingreso, así que Textiles (que no tiene semestre) nunca aparecía. Ahora es «Generación», ofrece todas las del catálogo (también las que aún no tienen nadie) y quien tiene dos generaciones aparece con cualquiera de ellas.
- **Foto de perfil:** al elegirla se abre un recuadro (`PhotoCropDialog`) para arrastrarla, acercarla (barra, rueda o pellizco) y centrar la cara; el círculo muestra lo que verá el avatar. Se guarda el cuadrado elegido y sube como cualquier foto. Por ahora solo en Editar perfil de Inductores.

## La ñ en el @ y el campo «Otra carrera» (2026-11-26, migración 0046, aplicada)
- **La ñ:** el @ de un usuario puede llevar ñ (muñoz). Al sugerir el @ desde el nombre, en el Excel y en el editor la ñ se conserva (las demás tildes se quitan). El correo interno de acceso sigue siendo ASCII: la ñ viaja como «+». Hay que aplicar la 0046 para que la base la acepte.
- **Otra carrera:** el campo ya no abre una segunda caja debajo: al elegir «Otra, que no está en la lista…» el selector se vuelve la caja para escribir (de una sola línea) con un botón «Lista» para volver.

## Inducciones previas y entrada automática (2026-11-26, migración 0045, aplicada)
- **Inducciones previas:** cada inductor tiene el campo **Inducciones que ya lleva** (`passports.prior_inductions`, de 0 a 40) en el registro de uno nuevo, en el editor de perfil y en el Excel (columna «Inducciones previas (opcional)»; vacío es 0). Un inductor nuevo empieza en 0; uno veterano se registra con 3, 4 u 8 y queda fijo. Lo que lleva = ese número + las carreras en que participa sin estar deshabilitado, así sube solo una por cada carrera (en el pasaporte, el PDF y la lista).
- **Otra carrera, cualquiera:** el catálogo solo tiene las ingenierías, así que el selector de «Otra carrera» no dejaba poner Derecho, Medicina… Ahora tiene la opción **Otra, que no está en la lista…** y se escribe el nombre (2 a 80 letras); en el Excel también se acepta tal como viene. Una carrera que no es ingeniería lleva la medalla genérica.
- **Entrada automática:** al crear una carrera (`create_event`) todo inductor activo con carrera entra solo como corredor, con la subtemática de su carrera en la temática de ESA carrera (`enroll_active_inductors`). Ancestros, deshabilitados, personas sin carrera o con una carrera sin subtemática quedan fuera. En la pestaña Inductores de la carrera el botón **Sumar a los activos que faltan** mete a quien se registró después o se quitó por error (nadie se repite ni se pisa lo ya ajustado). El aviso de «Nueva carrera» lo dice.

## Inducciones, doble programa y arreglos del panel (2026-11-26, migración 0044, aplicada)
- **Cuántas inducciones lleva:** la vista `passport_inductions` cuenta en cuántos semestres tiene la persona un registro no deshabilitado; sale en el pasaporte (la hoja de identidad y el PDF) y en la lista de Inductores («3 inducciones»). Dentro de una carrera cada persona tiene **Deshabilitar en la carrera**: esa inducción no cuenta, la persona queda sin grupo ni base y sus páginas de esa inducción no salen en el pasaporte.
- **Doble programa:** campo **Otra carrera** en el registro, el editor de perfil y la plantilla del Excel (columna «Otra carrera (opcional)»). Otra ingeniería trae su medalla; una carrera que no es ingeniería lleva la **medalla genérica** (un libro abierto bajo un sol entre dos ramas de laurel, con «PONTIFICIA · JAVERIANA» en el aro y el nombre de la carrera grabado). Dos carreras del mismo grupo (p. ej. Mecatrónica y Electrónica) comparten medalla y se muestra una. La hoja de identidad tiene los dos huecos («Tu carrera», «Tu otra carrera») y el PDF pone las dos medallas en la cabecera. Se leen aparte de las otras columnas: la app abre antes de aplicar la 0044.
- **Cambiar el @ («Sesión inválida»):** las llamadas a `/api/users` y `/api/account` pasan por `lib/apiFetch.ts`: si el servidor responde 401 renuevan la sesión una vez y repiten antes de pedir que se vuelva a entrar (un token vencido, con el reloj del computador desfasado, o renovado en otra pestaña, llegaba vencido al servidor).
- **Menú «Global» en el celular:** el velo de la hoja del menú quedaba por encima de la hoja (la regla general del velo de los ajustes le ponía `z-index: 70` y se comía los toques); ahora el velo va debajo de la hoja y de la barra.
- **Cajita «¿Qué es un inductor?»:** el texto va centrado, con una frase grande, dos de apoyo, un adorno dorado y el lema entre dos hilos.

## Inductores (global), segunda vuelta (2026-11-26, sin migración nueva)
- **Diseño:** la cajita «¿Qué es un inductor?» ya no se choca con los botones y ahora es un recordatorio de lo que significa ser inductor (acompañar, servir: «Amar y servir»), no una explicación de la app. Los botones de registrar y carga masiva quedaron sin subtextos, y se quitaron los textos de ayuda del formulario y de la carga masiva (solo los títulos: Descargar plantilla, Generación de quienes no la traen, Sube el archivo). Los botones para crear lo que falta (**Crear generación**, **Agregar carrera**) son píldoras doradas junto al campo.
- **Filtros:** cada grupo (**Carrera**, **Inducción** de ingreso, **Estado**) es un botón de menú del mismo tamaño con casillas y conteos, así uno con tres opciones y otro con treinta se ven igual; lo elegido sale debajo como chips que se quitan de a uno, y «Quitar filtros» es un botón propio. Se quitó «En: …» de las filas (todo inductor activo va en todas las carreras; dentro de una carrera solo se podrá deshabilitar).
- **Registro:** el **apodo es obligatorio** (formulario, editor y Excel), se pregunta el **@** (sale sugerido del nombre y se puede cambiar) y la plantilla trae la columna «Usuario (@)». En **Editar perfil** también se cambia el @: `PATCH /api/users { user_id, username }` cambia el correo interno del login y la fila juntos (y deshace el primero si el segundo falla); hay que avisarle a la persona.
- **Pruebas:** `tests/api/users.test.ts` (cambio de @), `tests/unit/inductors.test.ts` (apodo obligatorio, @ en el perfil, filtro por inducción).

## Inductores (global) renovado (2026-11-26, migración 0043, aplicada)
- **Solo aquí se registran inductores.** La página abre con la lista y una cajita «¿Qué es un inductor?»; sin textos que explican la pantalla. Dos botones grandes abren **«Registrar inductor/a nuevo»** (nombre, **carrera** del catálogo, **generación** obligatoria, apodo y la **canción** que se busca y se escucha ahí mismo) y **«Carga masiva con Excel»**.
- **El ingreso se llena solo** con la generación (Barbies → 2630): no se escribe. Si la generación no existe, un botón lleva a Generaciones. La carrera de la persona se guarda en su pasaporte (`passports.career`): al agregarla a una carrera se usa esa.
- **Carga masiva unificada:** una plantilla de ayuda (Nombre, Carrera, Generación, Apodo y la pregunta de la canción tal cual llega del formulario), una generación por defecto para quien no la trae, vista previa por persona (carrera y generación se corrigen ahí), búsqueda de canciones en Apple Music (espaciada) que el coordi **escucha antes de guardar**, y el Excel con usuarios y contraseñas al final. Quien ya estaba registrado solo recibe la canción. Se quitó el Excel de dentro de cada carrera y la tarjeta «Canciones desde un Excel».
- **Editar perfil** en cada fila: nombre, carrera, generación, apodo, canción y foto, con un solo «Guardar cambios». Antes no se podía editar el nombre ni la carrera.
- **«Todos los inductores»** con buscador (cada palabra tiene que empezar una palabra del nombre, apodo, carrera o @: «ana» ya no encuentra a Mariana) y **filtros en chips** que se pueden combinar: de una carrera se suman (Sistemas o Civil), entre grupos se cruzan (los ancestros de Sistemas). Se quitó «Sin ninguna carrera». El buscador ya no se ilumina doble al enfocarlo.
- **Pruebas:** `tests/db/passport-career-0043.test.ts`, `tests/unit/inductors.test.ts` y los estáticos de `admin-modes`, `generations` y `passports`.

## La canción del pasaporte (2026-11-26, migración 0042, aplicada)
- **Un fragmento de 30 s de la canción de cada inductor** (Apple Music / iTunes: búsqueda pública, sin cuentas ni claves) en la página de identidad del pasaporte, con **pausa**, **volumen** (donde el teléfono lo permite; en un iPhone mandan los botones del teléfono) y el enlace «Escúchala completa». Empieza al **abrir la portada** del pasaporte (un toque, que es lo que el navegador exige para dar sonido), se repite y se detiene al salir del pasaporte o al bloquear el teléfono.
- **El símbolo personal se quitó** (pasaporte, PDF, Inductores y `lib/symbols.ts`); sus columnas quedan en la base de datos sin usarse. El PDF muestra el título y el artista.
- **Inductores (global):** cada persona tiene «Elegir canción» (buscador con escucha previa) y una tarjeta **«Canciones desde un Excel»**: se sube el formulario («Nombre» y la columna de la canción), se busca cada canción en Apple Music para las personas **ya registradas** (espaciado, porque Apple limita las búsquedas a unas 20 por minuto), el coordi **escucha cada propuesta**, cambia la que esté mal y aplica las que estén bien; lo que escribió la gente es texto libre, así que la primera opción es una propuesta y solo viene marcada cuando contiene el título. Un enlace de Spotify o una persona sin registrar no se buscan.
- **Enlace de Apple Music:** si una canción no sale en el buscador (a veces solo está en otra tienda del catálogo), se **pega el enlace** de su página en Apple Music en el mismo buscador y se encuentra esa canción exacta; la búsqueda por texto prueba primero la tienda de Colombia y luego la de Estados Unidos. En el Excel, una respuesta que sea un enlace de Apple Music también se resuelve sola (un enlace de Spotify no).
- **Pruebas:** `tests/db/passport-song-0042.test.ts`, `tests/unit/songs.test.ts`, `tests/unit/pdf.test.ts`.

## La insignia se abre con zoom en el pasaporte (2026-11-25, sin migración)
- En la página de identidad del pasaporte, al tocar **«Tu carrera»** se abre la insignia en grande (la medalla con su cinta, en el mismo zoom de los sellos) con tres párrafos: **qué es tu ingeniería** (uno por carrera: Sistemas, Trónicas, Industrial, Biomec y Civil, y uno general para una carrera que la app no conoce), **qué es hacer ingeniería** y **la inspiración de la Cruz San Pedro Claver** con su valor en la comunidad javeriana (el servicio a los demás: ocho brazos abiertos como un sol que se reparte y la cinta con los colores de la bandera). Los textos están en `lib/insigniaTexts.ts` y hablan de «tu ingeniería», sin género.
- Las medallas son las **definitivas**: los cinco dibujos del borrador aprobado, con el mismo estilo (Civil se rehízo con contorno grueso y relleno oscuro) y centrados por su caja medida.
- Marcadas la **0040** y la **0041** como aplicadas.
- **Pruebas:** `tests/unit/insignia-story.test.ts`.

## Sin sellos de grupo e insignias: cuatro direcciones para elegir (2026-11-25, migración 0041, aplicada)
- **Sin sellos de grupo:** los grupos están representados por su insignia, así que se quitó la sección *Grupos* del taller de sellos y de la pantalla Grupos participantes. Los sellos quedan para generaciones, temática, subtemáticas, bases y comités (0041 borra los de grupo que hubiera).
- **Insignias (definitivas):** la insignia es la representación global de cada grupo de carreras: la medalla que representa a un javeriano. De las cuatro direcciones propuestas se eligió la **Medalla solar** y se llevó a su versión final a partir de la **Cruz San Pedro Claver** y de la **bandera de la Javeriana**: medalla dorada de ocho brazos en punta colgada de un pasador por una **cinta amarilla, blanca y azul** (los colores de la bandera, iguales en claro y oscuro: `--puj-yellow`, `--puj-white`, `--puj-blue`), aro grabado con el nombre de la carrera y «INGENIERÍA · JAVERIANA», y un centro esmaltado en el **azul de la bandera** con las **ilustraciones del borrador aprobado** (dos tonos de azul, contorno blanco y toques amarillos) redibujadas en vectores para que no se pixelen: computador con código (Sistemas), chip con circuito, engranajes y brazos robóticos (Trónicas), planta que brota de una tuerca con engranajes y pulso (Biomec), puente colgante sobre el agua (Civil) y brazo robótico con sus medidas (Industrial). El nombre y «INGENIERÍA · JAVERIANA» van grabados en su propia banda del aro, sin cruzarse con el dibujo. Dos versiones: **con cinta** (la grande) y **solo medalla** (listas y avatares). `Insignia.tsx` (`MedallaBadge`) + `InsigniaEmblems.tsx`; una carrera que la app no conoce conserva la placa de antes.
- **Dónde se usa:** reemplaza la placa en *Administración global → Insignias*, en la **página de identidad del pasaporte** («Tu carrera») y en su **PDF** (el SVG aislado define los colores de la bandera). Vista previa en `/preview/insignias-opciones`.
- **Pruebas:** `tests/unit/insignias.test.ts`.

## Centro de control con identidad Visado, en modo claro y oscuro (2026-11-24, sin migración)
- **Mismo idioma que el corredor y la base:** el panel ya no es una torre oscura con colores de instrumento (cian, verde radar): usa las mismas variables de la app y **sigue el modo claro y el oscuro** (interruptor en la cuenta del menú). Fondo con la trama de la entrada (papel en claro, noche en oscuro).
- **El mostrador:** el menú lateral es azul marino con la lámina dorada en lo activo (en el celular, la pastilla flotante del corredor con la hoja de «Esta carrera» arriba de ella).
- **Pases de abordar:** el encabezado de *Resumen y control* (`CarreraTicket`), cada carrera de *Todas las carreras* (el código es el talón), cada puerta de la ronda y la tira de indicadores (un solo pase, una celda por indicador, en vez de seis tarjetas iguales).
- **Tablero de salidas:** los vuelos en azul marino en los dos modos, con los estados en colores claros (`--on-hero-ok/warn/danger`).
- **Cada pantalla:** título con línea de lámina dorada y, en Preparación, la etiqueta «Paso n de 8» (el número del menú). Se quitaron los rótulos sobre los títulos («Administración global», «Flight Control»…).
- **Pruebas:** `tests/static/torre.test.ts` (sigue el modo de la app, usa el lenguaje de Visado, los colores del azul existen en los dos modos) y `tests/unit/panel-shell.test.ts`.

## Menú por niveles, segmentación por momento y taller de sellos (2026-11-24, migración 0040, aplicada)
- **Menú:** dentro de una carrera ya no se ve la administración global (se llega con *Todas las carreras*). El menú de la carrera se arregló (la marca y la cuenta quedan fijas y la lista se desplaza; antes se aplastaba) y se quitó la barra de pestañas de arriba, que repetía el menú. Se agrupa en **Resumen y control**, **Preparación** (8 pasos numerados en orden) y **En carrera** (Puntajes, Radar); según el estado de la carrera se abre uno u otro grupo.
- **Qué va en cada pantalla:** *Resumen y control* es la lista de pasos y pendientes mientras se prepara y la torre de control cuando corre; *Configuración* solo tiene ajustes (la lista de pendientes y el estado salieron de ahí). Cada pantalla muestra su lugar («Preparación · 3») y se llama igual que el menú (*Grupos participantes*, *Bases*, *Cruces*, *Puntajes*, *Radar*).
- **Taller de sellos:** *Administración global → Sellos* es el único lugar donde se crean y cambian los sellos; se elige para qué es (generación, temática, subtemática, grupo, base o comité) y, salvo las generaciones, la inducción a la que pertenece. Las secciones solo muestran los sellos de su sección (sin editar) con un botón al taller; la pestaña *Sellos* de la carrera desapareció.
- **Reglas en la base de datos (0040):** un sello solo puede ir en un elemento de SU carrera (temática propia, subtemática suya, grupo, base, comité que participa o su coordi) y se borra con su elemento.
- **Pruebas:** `tests/db/taller-sellos-0040.test.ts`, `tests/unit/panel-shell.test.ts` y `tests/static/admin-modes.test.ts` actualizado.
- Marcada la **0039** como aplicada.

## Generaciones con su sello, globales y permanentes (2026-11-23, migración 0039, aplicada)
- **Catálogo global:** nueva tabla `generations` (Champiñones, Peluches, Barbies, Minichips y Textiles, con el semestre en que entró cada una). Son de todas las inducciones y no cambian de una a otra.
- **Página nueva** *Administración global → Generaciones*: el sello de cada generación se puede cambiar (forma, color e imagen; mientras no se edite queda el de siempre, y *Volver al de siempre* lo restaura), se corrige el semestre, se agregan generaciones nuevas y se borran las que no tienen personas. El nombre no se cambia.
- **Se elige, no se escribe:** en Inductores (global) la generación de cada persona es un selector del catálogo (con un segundo selector si entró dos veces); la base de datos rechaza lo que no esté en el catálogo y lo guarda con el nombre exacto. El Excel de personas también se valida contra el catálogo.
- **Pasaporte y PDF:** usan el sello editado (con su imagen) de la generación; una generación sin sello todavía (Minichips) no muestra ninguno hasta que se edite.
- **Pruebas:** `tests/db/generations-0039.test.ts`, `tests/unit/generations.test.ts`, `tests/static/generations.test.ts`.

## Panel sin información repetida (2026-11-23, sin migración)
Auditoría de lo que se pedía o se mostraba en más de un lugar. Regla: **cada cosa se crea y se cambia en UN solo lugar; los demás la usan o la enlazan.**
- **Personas:** *Administración global → Inductores* es el único lugar donde se **crea** una persona (su login, identidad, ancestro, contraseña, eliminar) y muestra en qué carreras participa. Dentro de una carrera, *Inductores* solo **agrega a la carrera** a alguien ya registrado (carrera, rol, comité) o lo **quita de la carrera**; ya no se crean personas ni se elige otro semestre ahí, y el Excel masivo vive solo dentro de la carrera. La misma persona puede tener otro rol y comité en otra carrera sin tocar la primera.
- **Estado de la carrera:** `PhaseControl` solo está en *Resumen y control*; *Configuración* enlaza a él.
- **Sellos:** subir y editar sellos se hace solo dentro de la carrera (pestaña *Sellos*, con `CustomSealsManager`); *Biblioteca de sellos* (global) queda de solo lectura (los 15 de la app y un enlace por carrera).
- **Nombres:** *Grupos participantes* vs *Grupos organizativos*, *Puntajes* (no «Pasaportes», que es el pasaporte personal) e *Historial de resultados* con una sola entrada en el menú.
- **Pruebas:** `tests/static/admin-modes.test.ts` («nothing is entered twice in the panel») y `tests/db/inductor-participation.test.ts`.
- **A propósito se dejó:** asignar usuarios a grupos/bases (acceso a la app) es distinto del registro personal del pasaporte; *Cruces* (el calendario) y *Puntajes* (los resultados) muestran los mismos cruces con otro fin.

## Sellos de la carrera en los pasaportes y por inducción (2026-11-22, migración 0038, aplicada)
- **Pasaportes:** la página de cultura (subtemática) y la de comité muestran el sello que la carrera de ese semestre les dio (forma, color e imagen); sin sello editado queda el dibujo de siempre. También en el PDF. Los sellos de las bases editados se ven en los teléfonos y en el panel.
- **Editar los sellos actuales:** en la pestaña *Sellos* de una carrera cada subtemática, comité y base muestra su «sello de siempre» con el botón *Editar el de siempre* (nueva forma, color o imagen solo para esa carrera). Hay una sección *Bases*.
- **Cada sello, una inducción:** los sellos que se suben (global → Sellos) se atan a una carrera y solo cuentan para su límite de bases; los de siempre son de la 2710. Los sellos de comité y de subtemática son únicos dentro de cada inducción.
- **Carrera de prueba:** queda con sellos arbitrarios de todos los tipos y un coordi de prueba con sello dorado.

## Fase B del panel: lo propio de cada carrera (2026-11-22, migración 0037, aplicada)
- **Temática propia:** al crear una carrera se **copia** la plantilla de temática elegida (mitologías…) con sus subtemáticas y la subtemática de cada grupo de carreras; solo cambia esa carrera (pestaña *Temática*: renombrar, agregar, quitar subtemáticas y asignar una a cada grupo de carreras). *Grupos de carreras* (global) edita solo las plantillas.
- **Sellos de la carrera** (pestaña *Sellos*): temática, subtemáticas, grupos, comités y coordi, cada uno con su sello (forma, color e imagen convertida a tinta) y previsualización. Dentro de la carrera, dos elementos del mismo tipo no pueden compartir diseño (también lo exige la base de datos); no se reutilizan entre carreras. El **coordi** de la carrera recibe siempre el **sello dorado**, que se pone y se mueve solo al elegirlo.
- **Coordi y comités** (pestaña propia): el coordi de la carrera, qué comités participan en esa edición (se asignan los activos al crearla) y quién coordina cada uno (sello dorado), sin heredar nada; *Comités* (global) queda como catálogo (nombre, frase, agregar y quitar).
- **Inductores de la carrera:** la misma lista de inductores, fija en el semestre de esa carrera (no se puede cambiar de semestre); sus asignaciones son solo de esa edición. Se quitó «Nuevo semestre» (los semestres nacen con cada carrera).
- Marcada la **0036** como aplicada.

## Rediseño del panel: global, carreras y una carrera (2026-11-22, migración 0036, aplicada) — Fase A
- **Tres niveles:** *Todas las carreras* (`/admin`: tarjetas con código, estado, conteos y qué se puede hacer, la carrera de prueba, el historial y «Nueva carrera»), **una carrera** (`/admin/carreras/<id>/…`: encabezado con código, estado y lo permitido, y pestañas Resumen y control, Configuración, Grupos, Bases, Cruces, Usuarios, Pasaportes y Radar) y **Administración global** (Inductores, Grupos de carreras, Comités, Insignias, Sellos, Historial). Las direcciones viejas (`/admin/grupos`…) redirigen a la misma sección de la carrera abierta. Se quitó el interruptor Preparación / En carrera.
- **Código automático:** `create_event()` crea la carrera vacía con el siguiente código (2710 → 2730 → 2810 → 2830 → 2910…) y su semestre; nadie escribe el código ni nada se hereda.
- **Carrera de prueba permanente:** la que se llamaba «Carrera 2710» (con los datos de prueba) pasa a ser la carrera de prueba (marcada, no se elimina, se puede reiniciar también en curso) y se crea la 2710 real, vacía.
- **Sin eliminar carreras:** se quitó el borrado del panel; la base de datos también lo impide.
- **Estados:** Deshabilitada (configuración) → Habilitada → Iniciada → Terminada → **Finalizada** (historial, conservando todos sus datos; se puede reabrir). `PhaseControl` muestra «Ahora se puede…» en cada estado.
- **Insignias** (global): el logo de cada grupo de carreras (la plantita de Biomec…), con imagen propia, descripción, grupo y disponibilidad; no son sellos.
- **Fase B (pendiente):** temática y subtemáticas propias de cada carrera con sellos únicos, comités/coordi/inductores asignados por carrera con sello dorado del coordi, y usar la imagen de la insignia en el pasaporte.

## Inductores, comités, programas y temáticas desde el panel (2026-11-22, migración 0035, aplicada)
- **Inductores:** ahora se agrega **un inductor nuevo** con un formulario (nombre, carrera, rol, comité, generación, ingreso, apodo): se crea su usuario personal y se muestra la contraseña una sola vez; si la persona ya existía solo se le agrega el semestre. El Excel queda como *Carga masiva* plegable. Botón **Ancestro** (birrete): ya no está en la inducción, su perfil sigue activo 6 meses y luego queda deshabilitado; se puede **reactivar** o **deshabilitar ya** (filtro *Ancestros*).
- **Comités** (pestaña nueva): cada comité con su sello (dorado si tiene coordi), nombre y frase editables, **cambiar coordi** (por semestre, con aviso si no tiene), quitar/volver a ofrecer y **agregar** comités nuevos (sello genérico con su inicial).
- **Programas** (pestaña nueva): los grupos de carreras (Tronicas, Sistemas, Industrial, Biomec, Civil) con sus carreras (agregar, mover, quitar), la **cultura** de cada grupo en la temática elegida, y las **temáticas** (siempre existe la *Global*; se agregan temáticas y sus culturas, con su sello de muestra).
- La app lee estos catálogos al iniciar sesión (`loadCatalog`); antes de aplicar la 0035 sigue con las listas con las que se hizo.

## Sellos con color propio, límite de 15 bases y pestaña Sellos (2026-11-22, migración 0034, aplicada)
- **Color:** cada uno de los 15 sellos tiene un color propio, ligado a lo que dibuja (Horus ámbar, Anubis índigo oscuro, Khepri turquesa, Mjolnir acero, Loki esmeralda, los cuervos violeta, Zeus azul real, Pegaso celeste, Poseidón azul marino, jaguar naranja, águila café, Mictlán magenta, dragón rojo, Wukong lima, tigre rosa). Dentro de una mitología y entre mitologías no se repite ningún color (variables `--seal-*`, versión clara y oscura).
- **Más de 15 bases:** la base de datos lo rechaza con «Hay 15 sellos… primero hay que corregir los sellos» (en *Bases* y en la carga desde archivo).
- **Pestaña Sellos** (Preparación): galería de los sellos actuales con su color y mitología, y un formulario para subir más (la imagen se convierte a tinta en el navegador; nombre, mitología, color). Cada sello subido amplía el límite de bases en uno.

## Sellos de las bases sin repetir y con color por mitología (2026-11-22)
- Antes el color del sello salía del id de la base (el mismo sello podía verse en varios colores) y dos bases podían caer en el mismo sello. Ahora **cada mitología tiene su color** (griega azul, china rojo, mexicana verde, nórdica morado, egipcia ámbar), compartido por sus tres sellos y por ninguna otra mitología, y el sello **nunca cambia de color**.
- Las bases de la Carrera reciben los sellos **sin repetir** (hasta 15) y alternando mitologías: cada pantalla que carga las bases registra la lista (`registerSealRoster`) y la base número *i* (por id) toma el sello *i*. Un sello viejo de un pasaporte cuya base ya no está se dibuja con el sello que sale de su id.

## El sello se pone al dejar ir a los grupos (2026-11-22)
- El tercer paso (**Sello**) ya no se completa al calificar: queda «Falta» en la tarjeta de rotación y pasa a «Puesto» cuando la base confirma «Ya los dejé ir». Entonces los tres pasos quedan completos y la tarjeta se mantiene unos segundos antes de pasar al siguiente cruce.

## Revisión de la vista de las bases (2026-11-22)
- **Pantalla que se «bugueaba» al calificar:** varias recargas seguidas (una por cada puntaje) podían responder en desorden y pintar un estado viejo, o actualizar partes de la pantalla en momentos distintos. Ahora solo la última carga toca la pantalla y todo (cruces, equipos, rotaciones y confirmaciones) se aplica de una vez.
- Los tres pasos **Llegada / Etapas / Sello** se ven también mientras los grupos vienen en camino (Llegada «Falta», Etapas «0 de 3», Sello «Luego»).
- Auditoría a 375 px de todas las pantallas de la base: sin desborde horizontal, sin botones menores de 40 px y sin textos menores de 12 px (salvo el arte del sello).

## Retoques de texto y pantalla (2026-11-22)
- «carrera» va en minúscula en los textos de la app cuando no inicia la oración. Aviso de estado: solo «La carrera aún no empieza» / «La carrera terminó». Rol en la cuenta: «Inductor base».
- Cruces de tu base: solo las cajas de etapa van centradas. Tutorial: los puntitos de progreso van centrados. El diálogo de apurar a ambos lista un grupo por línea («GRUPO, falta 3:20»).

## Ajustes finos y «coordi» (2026-11-22, migración 0033, aplicada)
- «Coordinador» pasó a **«coordi»** en todos los textos de la app. El título de la notificación al inductor cambia con la migración 0033 («Aviso del coordi»).
- **Apurar:** el botón descansa 16 s; la migración 0033 baja el límite del servidor de 20 s a 15 s (con 20 s el aviso justo después fallaba con «No se pudo enviar el aviso»).
- **Mapa:** «Centrar» enmarca toda la Javeriana (calle 39 a 45, carrera 7 a la Circunvalar) y los dos botones del mapa son solo icono.
- Equipos de la Carrera: la fila se ve amarilla al elegirla (la tarjeta abre 220 ms después). Cruces de tu base: todo centrado. «Equipos en rotación» ya no lleva el icono (queda en el botón). «Apurar a los grupos» ya no se ilumina en amarillo.
- Al **terminar** la Carrera, el sonido de alertas y las notificaciones de ese teléfono se desactivan solos.

## Pulido de la base y del tutorial (2026-11-22)
- **Tutorial:** textos más cortos, el marco iluminado siempre cabe en la pantalla y los pasos sin nada que señalar salen centrados. Pasos nuevos: activar notificaciones, alertas con sonido y modo claro/oscuro. El tutorial y las ventanas emergentes bloquean el scroll del fondo.
- **Aviso de la Carrera (candado)** en Resultados y Mi base: separado de la barra superior.
- **Mapa:** botón de centrar en la Javeriana solo con el icono (también en el editor de ubicación de la base).
- **Cruces de tu base:** las cajas de etapa van centradas. **Equipos de la Carrera:** la fila se pone amarilla al elegirla. **Ticket de la base:** solo dice «Inductor base».
- **Carrera Terminada:** *Cambiar foto* y *Cambiar ubicación* quedan bloqueados.
- **Alertas y sonidos:** fuera de *Iniciada* las alertas del coordinador no se muestran ni suenan en bases y corredores (las de demora ya solo corrían iniciada).

## Ajustes de la base: tutorial, apurar y cruces (2026-11-22)
- **Ver tutorial** solo en la pestaña *Ronda* (en las demás queda un aviso corto de que la Carrera no ha empezado). El tutorial ahora señala la tarjeta o el botón de cada paso.
- **Apurar:** al presionar se pone amarillo; tras enviar un aviso los botones descansan 15 s (siguen tocables: si se pulsan sale «Espera un momento… espera N segundos»).
- **Próximos equipos** (`NextRound`) vuelve y no se quita en ningún momento de *Ronda*.
- **Cruces de tu base:** ahora son tarjetas con marcador, equipo ganador y quién ganó cada etapa (`CrucesList`).

## Estados de la Carrera, tutorial y reloj desde la rotación (2026-11-22, migración 0032, aplicada)
- **Cuatro estados** (`events.phase`): *Deshabilitada* (borrador o historial), *Habilitada* (lista, sin actividad), *Iniciada* (corre el tiempo y las bases actúan) y *Terminada* (bloqueada, para validar). Un solo control, `PhaseControl`, en *Preparación → Carrera* y arriba de *En vivo*, con el estado en pasos y los botones que tocan: Habilitar, Iniciar, Terminar, Reiniciar, Deshabilitar. Todo pasa por `event_action()` en la base de datos.
- **Habilitada:** bases y corredores ven sus pantallas con un aviso («La Carrera aún no empieza») y todos los botones desactivados; la base de datos lo exige (una base no puede confirmar llegada, calificar, avisar ni confirmar rotación hasta que se inicie). Botón **Ver tutorial** (solo bases y corredores): un recorrido por las pantallas y opciones (`Tutorial`, pasos en `lib/tutorials.ts`) que cambia de pestaña solo y señala los elementos.
- **Iniciada:** corre el tiempo y se habilitan los botones. El reloj de la primera ronda cuenta desde el inicio de la Carrera.
- **Terminada:** los botones se bloquean otra vez; el coordinador valida puntajes y top (puede corregir). **Deshabilitar** pasa al Historial y reinicia el avance como antes (descarga los resultados primero). **Reiniciar** (solo desde Terminada) borra el avance SIN Historial y deja la Carrera Habilitada para otra prueba.
- **Reloj desde el aviso de rotación:** la demora cuenta desde el aviso de rotación de la ronda anterior (o desde que terminó el cruce, si no hubo aviso o es más tarde), en la base (cronómetro), en el corredor, en el coordinador y en `check_delays()`. Solo corre con la Carrera Iniciada.
- La **X** de las ventanas emergentes (cuenta, equipo, sello, tutorial) ahora es roja.

## Ronda en cuatro momentos y ajustes (2026-11-22)
- **Ronda, una sola cosa a la vez (base):** 1) *En camino*: los dos grupos con su reloj, de dónde vienen y «Apurar» (uno o los dos) y, debajo, «Ya llegaron ambos grupos»; sin pasos ni tablero. 2) *Llegaron*: solo las tres etapas por calificar. 3) *Calificados*: solo el botón «Ya los dejé ir» de la tarjeta de rotación, que se habilita cuando llega el aviso del coordinador. 4) Al dejarlos ir arranca el siguiente cruce con su reloj. Se quitaron el banner «grupos en demora» y la tarjeta «Próxima ronda» (el reloj las reemplaza). Nota: el reloj cuenta desde que terminó el cruce anterior (igual que la alerta de demora), no desde el aviso de rotación.
- **Resultados:** la fila del equipo vuelve a iluminarse de amarillo, pero solo mientras se mantiene presionada (el dedo debe quedarse quieto ~100 ms; se apaga al moverse o cuando el navegador toma el toque para hacer scroll) o con el puntero encima en el computador (`TeamNames`, `data-pressed`).
- **Cancelar** del editor de ubicación ahora es rojo.

## Barra sin campana, cronómetro de traslado y avisos a un grupo (2026-11-22, migración 0031, aplicada)
- **Sin campana:** los interruptores de sonido y notificaciones pasaron a la hoja de la cuenta, entre «Modo oscuro» y «Cerrar sesión» (runner y base; `AppShell alerts` → `AccountMenu alerts`). Un punto dorado en el avatar avisa que el sonido está apagado. El nombre en la barra ya tiene más espacio. El aro dorado del avatar pequeño volvía a quedar blanco por una regla repetida más abajo: arreglado.
- **Rotación:** la tarjeta «Equipos en rotación» solo aparece cuando el último cruce terminado tiene sus 3 etapas calificadas.
- **Cronómetro de traslado (base):** con el cruce sin llegada confirmada, la tarjeta muestra cada grupo con «Viene de <base> · máximo N min» (el tiempo de ese tramo de *Cruces* o el máximo de la Carrera), un reloj que cuenta hacia atrás y pasa a «+m:ss de más» al cumplirse el tiempo, y un «Apurar» por grupo más «Apurar a los grupos» (los dos). Un grupo que juega otra vez en la misma base o que aún juega su cruce anterior no se puede apurar. Si queda tiempo, el diálogo avisa «Todavía les queda tiempo…» y deja apurar de todos modos. El banner de demora apura solo al grupo atrasado cuando es uno solo (`legInfo` en `lib/delays.ts`).
- **Avisos a un grupo (0031):** `alerts.team_id`; el aviso y la notificación llegan solo a los corredores de ese grupo y el corredor del otro ni lo lee. 
- **Mi base:** «Ubicación guardada» queda debajo de «Cambiar ubicación»; se quitaron «¿La base se movió?…» y «Toca el mapa para mover el punto»; los botones quedan «Usar mi ubicación» arriba y «Cancelar» / «Guardar ubicación» lado a lado; el nombre del sello también abre el sello grande.
- **Resultados:** las filas de equipos ya no se iluminan de amarillo al desplazar (era el estilo `:hover` / `:active` de los botones dorados pegado por el tacto); solo un puntero real tiene un hover suave.

## Preguntas con respuesta y ajustes de Mi base (2026-11-22, migración 0030, aplicada)
- **Mínimo 5 preguntas con su respuesta:** en *Bases* cada base muestra 5 filas (pregunta y respuesta) y se pueden agregar hasta 10; para activar una Carrera cada base debe tener 5 completas (`event_problems`). En *Mi base* el inductor ve la respuesta debajo de cada pregunta. La carga masiva acepta hasta 10 columnas «Pregunta N» y «Respuesta N».
- **Sello de la base:** se quitaron los textos «Toca el sello…» y «Este es el sello que recibe cada grupo…». El nombre que lleva el sello es el de la base real (en las vistas previas es una base de ejemplo llamada Atrio).

## Cambios de la pantalla de base (2026-11-22, migración 0029, aplicada)
- **Orden de las etapas:** ahora se califica primero el minijuego, luego la pregunta y por último la barra (`SCORE_ITEMS`). Cambia en todas las pantallas que las listan (base, corredor, matriz de Pasaportes, Excel de resultados).
- **Avisos:** apurar a los grupos ya no pide un mensaje: solo confirmar o cancelar (aviso fijo «Apúrense: la base los está esperando»), y se quitó el texto de «les llega como notificación…». Se quitó también el texto de «cuando estén los dos grupos en tu base, confírmalo…». Todos los diálogos de la base usan `confirmDialog` (pregunta, detalles, verbo y ícono).
- **Equipos en rotación (0029):** al calificar un cruce, la base ve la tarjeta «Equipos en rotación»: espera el aviso del coordinador y entonces confirma «Ya los dejé ir». El coordinador tiene en *En vivo* la tarjeta «Rotación · ronda N»: avisa a todas las bases (suena su teléfono) y ve cuántas ya confirmaron y cuáles faltan.
- **Resultados:** tocar un equipo abre su foto en grande, como en la pantalla del corredor.
- **Mi base:** una caja con el sello de la base; al tocarla se ve grande, con la mitología a la que pertenece y qué significa (`story` de cada sello).
- **Círculo dorado:** vuelve el círculo dorado alrededor de la foto de la persona en su cuenta.

## Historial de puntajes (2026-11-22, migración 0028, aplicada)
Como las Carreras no se eliminan, al desactivar una se guarda antes del reinicio su tabla final y cada punto de cada cruce (`event_archives`, con los nombres escritos). Pantalla nueva *Historial* en Preparación: la tabla final y, plegado, cada punto ronda por ronda; el coordinador puede borrar una copia.

## Las Carreras se desactivan, no se eliminan (2026-11-22)
Decisión del coordinador: al terminar una Carrera no se elimina; se desactiva y queda como historial. Costo en espacio despreciable (unos 10 MB de fotos por Carrera) y se mantienen vivas las fotos de grupos y bases que usa el sello dorado del pasaporte. Desactivar reinicia los puntajes de esa Carrera (`reset_event_progress`), así que el historial conserva grupos, bases, usuarios y cronograma, no los puntos.

## Fotos en dos tamaños, respaldo y que el proyecto no se pause (2026-11-22)
Antes de seguir con correcciones se cuidó el espacio y los datos para el largo plazo.
- **Fotos en dos tamaños:** cada foto nueva se sube a 1000 px (el sello dorado, los diálogos) y con una copia de 240 px (`-s.jpg`) para avatares, escudos y listas (`PhotoImg`). Las fotos anteriores no tienen copia pequeña: la pantalla vuelve sola a la grande. Al borrar una foto se borran las dos. Las listas bajan a menos de la quinta parte de lo que descargaban.
- **Respaldo:** `scripts/backup.ts` copia todas las tablas (JSON), los usuarios (solo id y @: las contraseñas no se pueden exportar) y todas las fotos a `../carreapp-respaldos/AAAA-MM-DD-HHMM` (fuera del repositorio: tiene datos personales). Solo lee. Una prueba exige que cubra cada tabla que crean las migraciones. El plan gratis de Supabase no guarda respaldos propios: conviene correrlo después de cada bloque importante y antes de la Carrera, y copiar la carpeta a un USB o a una carpeta privada.
- **Que el proyecto no se pause:** un proyecto gratis se pausa tras una semana sin actividad. `api/keepalive.ts` (llamado una vez al día por el cron de `vercel.json`) pide una fila a la base y cuenta como actividad. Funciona mientras Vercel siga desplegando el proyecto; con el plan pago de Supabase no hace falta.
- **Retirar a una persona:** el botón de *Inductores* ahora dice «Retirar» y avisa que antes descargue su PDF; borra su usuario, su foto (y la copia pequeña) y sus sellos.

## Los sellos nuevos entran al pasaporte y a las bases (2026-11-21)
Después de elegir en las galerías (`docs/logo/sellos/`) se puso todo en la app. Migración **0027** (pendiente de aplicar a mano).
- **Sellos de las bases:** los quince de mitologías (Horus, Anubis, Khepri, Mjölnir, Loki, los cuervos, Zeus, Pegaso, Poseidón, el jaguar, el águila, Mictlán, el dragón, Wukong y el tigre) son ahora el sello de cada base (`Stamp.tsx`). Lo que se guarda es **solo la tinta** (`public/sellos/ink/*.png`: blanco donde hay tinta, transparente donde hay papel; las imágenes originales no están en el repositorio) y el navegador la usa como máscara (`InkPicture`), así toma la tinta del sello y sigue el tema. El sello de una base sale de su id (`sealForSeed`), con su silueta (hexágono, escudo, arco, óvalo, tablilla…), el nombre en una banda debajo (sin tapar el dibujo) y el código con la ronda; la tinta y la inclinación también salen del id. Los cinco primeros sellos en el orden de prioridad (`SEAL_ORDER`) son de culturas distintas. Los archivos de tinta no se precargan en el service worker.
- **Comités:** hay seis (se suma **Bienvenida**: un escudo azul con el chaleco). **Meraki** cambia: la mariposa de perfil a color en un óvalo, con «Con el alma, la pasión y el corazón». Los coordinadores llevan el mismo sello en dorado. **Una persona puede estar en varios comités** (`extra_committees`, `extra_leads`): el pasaporte tiene una página por comité, y *Inductores* tiene un botón por comité (no está → miembro → coordina).
- **Generaciones:** Peluches (arco), Barbies (ticket), Champiñones (bloque) y Textiles (carrete con la T) tienen su sello en el DNI, hechos con las imágenes pasadas a tinta. Minichips queda sin imagen hasta definirla. Cada semestre se nombra con 2X10 / 2X20 (intersemestral) / 2X30.
- **DNI:** la carrera ahora es una **placa** grabada (guilloché, filo dorado, dibujo en línea gruesa): computador, tarjeta de circuito, planta sobre una tuerca, casco y fábrica.
- **PDF:** una página por comité, la placa y el sello de generación; las imágenes se incrustan antes de dibujar las páginas.
- `scripts/apply-extras.ts` aplica los comités extra y la generación de Textiles a la base que ya está corriendo, sin tocar contraseñas (el archivo con los usuarios es local y no se sube).

## Reinicio y semilla de la Carrera 2710 (2026-11-20)
`scripts/seed-2710.ts` deja la base de datos lista para la inducción 2710 (Mitologías): borra todos los usuarios menos el administrador, las Carreras, las inducciones, los pasaportes y las fotos, y crea la inducción 2710, la Carrera 2710 con 18 grupos y 17 bases ficticios, 54 cruces (6 rondas, nadie repite rival), el usuario de cada grupo y de cada base, y el pasaporte personal de los 59 inductores del Excel (con su @, apodo, comité, generación e ingreso). Se corre en el computador del mantenedor con la llave de servicio (`--dry` solo muestra el plan; `--yes` borra y crea) y escribe `credenciales-2710.xlsx` con todas las contraseñas, que **no se sube a git** (está en `.gitignore`, igual que el Excel de inductores: son datos personales).
- **Nomenclatura de los semestres:** la primera parte del año es `2X10`, la segunda `2X30` y los intersemestrales `2X20`. Generaciones: Minichips 2710, Barbies 2630, Peluches 2610, Champiñones 2510; "Pendiente" queda sin generación hasta definirla; quien entró dos veces ("Barbies / Pendiente") guarda las dos y su ingreso es el más antiguo.
- **Roles:** "Coordi …" es coordinador; los demás se reparten (los del comité Carrera primero) en corredores (parejas de carreras distintas) y gente de base. El Excel no dice quién corre ni quién atiende una base, así que es una distribución de prueba que el coordinador corrige en *Inductores*. El líder dorado de un comité solo se marca cuando coordina uno solo (Clausura, Conzumo y Carrera); Caos tiene dos coordinadores y se elige a mano.
- Los grupos y las bases usan las fotos del campus que trae la app; la Carrera se deja activa si pasa `event_problems()`.

## El pasaporte es el de toda la vida en la inducción (2026-11-20)
El pasaporte va a existir en muchas inducciones, así que se separó lo general de lo de cada inducción (migración **0025**, pendiente de aplicar a mano; 0024 ya está aplicada).
- **Portada y página de identidad generales** (el "DNI" de la inducción): nada de mitologías, comité, papel ni pareja. Llevan el **símbolo de su carrera** (cinco: *sistemas*, *trónicas* —Mecatrónica, Redes y Electrónica—, *industrial*, *biomec* —Bioingeniería y Mecánica— y *civil*) con el nombre de la carrera, la foto, el apodo y el símbolo personal, **cuándo ingresó a inducción**, la **generación** (con su espacio para el sello, vacío hasta que se sepan las generaciones), el @ y un número que es el mismo toda la vida.
- **Cada inducción trae sus propias páginas**, en su temática: la **página de la inducción** (la firma "Inducción 2710 · Temática Mitologías", las palabras de los coordinadores y la cultura que le tocó, con su papel, grupo y pareja), la **página del comité** (su sello —dorado si lo coordina—, las palabras de su comité y un **sello dorado con la foto**: la del grupo con el que corre un corredor, o la de su base si atiende una, porque no corre ni tendrá sellos de bases) y las **páginas de visados**. Después van **páginas en blanco** para las próximas inducciones. Una temática que la app todavía no conoce (la 2720, "casas de Harry Potter") sale con páginas neutras y su propio nombre, nunca con las culturas de otra temática.
- **El coordinador** escribe las palabras de la inducción y de cada comité (*Inductores → Palabras para los pasaportes de esta inducción*), y **pone el apodo, el símbolo y su nombre** de cada persona (también el apodo por Excel). **El apodo y el símbolo ya no se eligen en Mi perfil**: se ponen una sola vez. Mi perfil queda con el @, la contraseña y el PDF.
- **Se quitó la versión del coordinador** (torre de control oscura) y las versiones por papel del cuaderno: se ve igual para todos, porque el próximo coordinador será otra persona y el papel cambia de inducción en inducción.
- El texto de la carga de inductores deja claro que la temática y la cultura son solo de esa inducción. El **PDF** sigue la misma estructura (portada y DNI generales, tres páginas por inducción, visados y dos páginas en blanco) y trae las fotos del grupo o la base.

## La identidad del pasaporte: comités, generación, apodo, símbolo, cuenta y PDF (2026-11-19)
Con la migración 0023 ya aplicada, el pasaporte personal se completó con lo que lo vuelve de cada persona (migración **0024**, pendiente de aplicar a mano).
- **Sello del comité.** En la inducción hay cinco comités y cada uno tiene su sello, dibujado con la mitología de la temática: **Clausura** (la bata azul con la que Homero recitaba sus poemas), **Meraki** (el comité de los inductores para los inductores: Psique, el alma, como una mariposa), **Conzumo** (la copa de vino de Dionisio), **Carrera** (las olimpiadas: un corredor dentro de la corona de laurel) y **Caos** (Prometeo y el fuego que enciende otros fuegos). **El coordinador de cada comité tiene el sello dorado** (oro, con una corona de rayos y "coordinador" en el anillo); cada comité tiene un solo coordinador por semestre. Galería en `/preview/comites`.
- **La cultura que te tocó** ya no usa las figuras de los sellos de las bases (Mjölnir, Medusa, el dragón…): es un dibujo propio del *lugar* de cada cultura (un drakkar, un templo, una pirámide, una pagoda, las pirámides con el sol) en un sello único, "Cultura nórdica · Te tocó".
- **Página "Mis sellos"** del pasaporte, con los cuatro sellos de identidad: comité, cultura, **generación** y **cuándo ingresó a inducción**. Mientras la generación o el ingreso no estén definidos (la lista de generaciones se sabrá después) queda el espacio vacío, con su anillo punteado, y el coordinador los pone desde *Inductores*.
- **Apodo y símbolo personal** (el gato blanco de uno, otro animal o cosa para cada uno): cada persona los elige en **Mi perfil** (40 íconos, sin emojis, y un nombre para el símbolo) y salen en la página de identidad.
- **Mi perfil:** también cambian su **@** y su **contraseña** (piden la contraseña actual; el cambio de @ lo hace el servidor, `api/account.ts`) y, si la olvidan, el coordinador sigue pudiendo generarles una nueva.
- **Páginas en blanco** como un pasaporte de verdad: nunca menos de cuatro páginas de visados (se llenan con el tiempo; se agregan más cuando hacen falta).
- **PDF de recuerdo:** *Mi perfil → Descargar mi pasaporte en PDF* arma en el teléfono un PDF A5 de 7 páginas o más (cubierta, identidad, mis sellos, visados con las páginas en blanco e historial). Dibuja las páginas como SVG con los mismos componentes de la pantalla, el navegador las vuelve imagen y `lib/pdf.ts` las junta en el archivo (sin librerías ni subir nada). En el celular abre el menú de compartir (para guardarlo en Archivos) y en el computador lo descarga. Se ve en `/preview/pasaporte-pdf`.
- **Inductores (coordinador):** comité, "coordina el comité", generación e ingreso por persona; el Excel acepta las columnas opcionales *Comité*, *Generación*, *Ingreso* y *Apodo*, y el Excel de contraseñas trae el comité.
- Migración 0023 aplicada el 2026-11-19.

## Pasaporte personal del inductor (2026-11-19)
Un regalo para los inductores y la base para que CarreApp siga años en la inducción: cada inductor tiene **un usuario personal (@)** que abre **su pasaporte**, un espacio propio donde queda, semestre tras semestre, su paso por la Carrera con los sellos de cada temática. Es aparte del usuario del grupo (el que entra a la operación en vivo).
- **Del Excel al @:** el coordinador sube el Excel de inductores (*Nombre*, *Carrera*, opcionalmente *Rol*) en **Preparación → Inductores**. La app muestra una vista previa con la cultura, el papel y el @ de cada uno, crea los usuarios y **devuelve otro Excel** con el @ y la contraseña de todos (`write-excel-file`, se descarga solo y se puede bajar de nuevo en esa sesión). El @ es el primer nombre y el primer apellido (`persona1`; si se repite, la inicial del segundo nombre o un número). Quien ya tenía pasaporte de otro semestre **conserva su @** y solo recibe una página nueva.
- **Una cultura por carrera, según la temática del semestre** (`src/lib/themes.ts`). En *Mitologías*: Sistemas → nórdica; Mecatrónica, Redes y Electrónica → griega; Industrial → mexicana; Bioingeniería y Mecánica → china; Civil → egipcia. Si una carrera no tiene regla, el coordinador elige la cultura. Otro semestre con otra temática solo necesita una entrada nueva en ese archivo.
- **El coordinador decide después** quién corre, quién es base y quién coordina (él también está en la lista), corrige la cultura, sube la **foto** (cámara), genera otra contraseña o elimina el pasaporte, y **enlaza a cada corredor con su grupo de dos** (o a cada base con su base).
- **Tres versiones del pasaporte** (`/pasaporte`): *corredor* (el viajero: su grupo, con quién corre y un sello por cada base que su grupo terminó), *base* (mostrador azul: su base y un sello por cada cruce atendido) y *coordinador* (torre de control, siempre oscura: una Carrera cerrada es un sello). Cubierta que se abre al tocarla, página de identidad (foto, carrera, cultura, papel, grupo o base, @ y número de documento), páginas de sellos con el **visado de entrada** de la cultura, e **historial** de todos los semestres. Cada cultura pone su color, el borde de sus páginas (runas, greca, escalones, nubes, loto) y el emblema de su cubierta (Mjölnir, Medusa, la Piedra del Sol, el dragón, el ojo de Horus).
- **Los sellos se guardan para siempre:** al desactivar una Carrera, antes de reiniciarla, se archivan los sellos de cada pasaporte (migración 0023). Mientras la Carrera corre se ven en vivo.
- **Migración 0023 (aplicar a mano en el SQL Editor):** `terms`, `passports`, `passport_records`, `passport_stamps` y las funciones `my_passport_context()` / `my_live_stamps()`. Hasta aplicarla, *Inductores* avisa "Falta aplicar la migración 0023" y nada más cambia.
- **Seguridad:** el usuario personal **no tiene perfil** (`profiles`): no puede leer grupos, bases, cruces ni puntajes; solo su propio pasaporte (`api/users.ts` lo crea con el rol `member` en `passports`).
- Pantallas de ejemplo: `/preview/pasaporte-corredor`, `/preview/pasaporte-base`, `/preview/pasaporte-coordi` (`?cultura=griega|mexicana|china|egipcia`, `?portada`, `?pagina=1`) y `/preview/inductores`.
- Sellos de la temática: la galería de propuestas (`docs/logo/sellos/`) sigue pendiente de elegir; los sellos de las bases siguen siendo los de siempre.

## Login: se probó escribir el nombre a pluma y se dejó quieto (2026-11-19)
Se probó que "CarreApp" se escribiera trazo a trazo en varias escrituras (como el saludo del iPhone) junto al escudo y no gustó: **el login volvió a ser estático**, como antes (escudo y nombre en blanco, tamaños de siempre). Se quitaron la animación, sus trazos generados y la herramienta que los hacía; no queda ninguna pantalla de bienvenida.
- **Se queda el velo oscuro** en la parte de abajo de la foto (`.login-hero::after`), que sí gustó: oscurece la foto abajo y da fondo a "Gestión en vivo de Carrera". El degradado que ya había quedaba debajo de la foto y no se veía.
- Está en el historial de git (commits `feat: login writes the name CarreApp stroke by stroke…` y `feat(tools): generator of the pen strokes…`) por si se quisiera retomar.

## Migración 0022 aplicada (2026-11-19)
El mantenedor aplicó a mano `0022_score_needs_arrival.sql`: la base de datos ya rechaza el puntaje de una base que no confirmó la llegada. Están aplicadas todas las migraciones, de la `0001` a la `0022`.

## Correcciones del tester: carga fallida, apurar desde el aviso, llegada obligatoria, botón legible y contraseñas (2026-11-19)
Se corrigieron los hallazgos de la sexta ejecución del agente `carreapp-tester`.
- **Error de red ≠ "sin Carrera":** si la primera carga falla (mala señal), corredor y base ven *No pudimos cargar tu pantalla* con *Reintentar* (`LoadFailed`), en lugar de "No hay ninguna Carrera activa para tu usuario". Sigue reintentando solo.
- **Apurar desde el aviso de demora:** el aviso de la base ahora lleva su propio botón *Apurar a los grupos* (sirve también cuando el grupo va tarde para la *próxima* ronda, que no tiene tarjeta con ese botón) y confirma con *Aviso enviado*.
- **Migración 0022 (aplicar a mano en el SQL Editor):** una base solo puede calificar si ya confirmó la llegada (`validate_score` exige `arrived_at`; el coordinador queda exento). La pantalla muestra las etapas solo con la llegada confirmada y, si la base de datos la rechaza, dice "Primero confirma que llegaron los dos grupos". Las pruebas de reglas ahora confirman la llegada antes de calificar.
- **Botón deshabilitado legible:** un botón principal deshabilitado es una pieza lisa y apagada (texto 6,6:1 en claro y 6,8:1 en oscuro) en lugar de un dorado desvanecido (~2:1).
- **Contraseñas sugeridas más fuertes:** llevan cuatro dígitos al azar al final (`D3lF1nZ4p4t00482`), porque las listas de palabras viajan con la app y el @ de un corredor es visible a los demás corredores (0021). El @ sigue visible a propósito. Conviene regenerar con *Cambiar contraseña* las contraseñas de corredores creadas antes de hoy.
- Documentación: pruebas (~510), "puntos del propio grupo" en la barra del corredor, nota del @ en Roles y permisos.
- Vistas de ejemplo nuevas: `/preview/base-demora` y `/preview/carga-fallida`.

## Migración 0021 aplicada (2026-11-19)
El mantenedor aplicó a mano `0021_team_contacts.sql` en el SQL Editor de Supabase. Con ella la ficha de cada equipo en *Top* muestra el @ de su corredor. Ya están aplicadas todas las migraciones, de la `0001` a la `0021`.

## Base: la ventanilla de visado (2026-11-19)
La pantalla de la base se veía plana al lado de la del corredor. Se le aplicó todo lo hecho en el corredor y se le dio una identidad propia: el inductor es el **oficial de migración** que sella los pasaportes.
- Del corredor: pase azul marino con muescas y talón, pestañas blancas de carpeta (*Equipos de la Carrera*, *Cruces de tu base*, *Lo que se explica*, *Posibles preguntas*, *Dónde queda*), fondo con el patrón, transición lateral entre pestañas, barra inferior flotante sin recarga de la vista, la campana (`AlertBell`) en lugar del panel de alertas en línea, título "Mi base" solo en *Ronda* y la tarjeta oscura de cierre.
- **Pase de la ventanilla** (`BaseTicket`): foto y nombre de la base, código de aeropuerto y, en el talón, los visados sellados.
- **Mostrador** (`MatchCard`): borde superior en la **tinta del sello de la base** (acento de toda la pantalla), placa de puerta, el sello de la base, tres pasos (*Llegada · Etapas · Sello*) con su estado, los grupos como pasajeros con su vuelo `JV 2xx` y si están en camino o en la puerta, etapas numeradas y el ganador elegido en el azul del pase.
- *Próxima ronda* es otro pase con los dos grupos; al terminar todo aparece *Ventanilla cerrada*.
- Vistas de ejemplo nuevas: `/preview/base-llegada` (esperando a los grupos) y `/preview/base-fin` (ventanilla cerrada).
- Sin cambios de base de datos ni de comportamiento: confirmar llegada, apurar y calificar funcionan igual.

## Corredor: revisión de la interfaz (2026-11-19)
Revisión de todas las pantallas del corredor en claro y oscuro a 390x844, 375x667 y 360x640, midiendo desbordes, objetivos táctiles, texto pequeño y recortes.
- **Pasaporte cortado (bug real):** la hoja de sellos necesitaba 624 px y la hoja medía 540, así que se recortaba la segunda fila de sellos y las líneas de lectura. Ahora todas las hojas miden 600 px (`--leaf-h`), la hoja crece si algún día necesita más (nunca recorta), los sellos son un poco más chicos (108) y la página 1 ya no repite el mapa en una lista: el mapa es más alto y se ven los códigos con letra de 12 px.
- **Demasiado dorado:** se quitaron la línea dorada de la barra, la tira de lámina de los tickets, el anillo dorado del avatar, el marco y la cinta de las hojas, los filetes dorados de las celdas, el borde dorado de la ficha del equipo y el dorado del marcador y de la etapa activa. La pestaña activa es una pastilla clara con el icono dorado. El dorado queda para la portada, el botón principal y los rótulos pequeños.
- **Amarillo en oscuro:** el marcador `0–1` ya no es amarillo chillón y el patrón del fondo se atenúa en modo oscuro para que las tarjetas manden.
- Sin desbordes horizontales ni botones menores de 40 px en Visado, Pasaporte, Top y recorrido completo. El texto pequeño que queda está dentro de los sellos (decorativo).

## Corredor ronda 4: fichas de equipos, pasaporte sólido y arreglos (2026-11-19)
- **Migración 0021 (aplicar a mano en el SQL Editor):** `team_contacts()` entrega el @ de los corredores de cada grupo de la propia Carrera. Sin ella la app funciona, pero la ficha del equipo sale sin @.
- *Top*: tocar un equipo abre una ficha con su foto grande y el @ de su corredor.
- Hoja de la cuenta: bordes arreglados (recorta la cinta dorada con las esquinas) y el rol va en una línea aparte debajo del @.
- El botón "Ver mi pasaporte" del recorrido completo estaba invisible: el estilo general de los botones dorados le pintaba un brillo encima y el texto azul quedaba sobre azul.
- Mapa: vuelve la vista **desde arriba** (botón que alterna con la vista 3D) y el control de zoom y brújula; "Centrar" respeta la vista elegida.
- Pasaporte: totalmente sólido (sin vetas ni transparencias), sin desplazamiento interno (el itinerario es una cuadrícula de dos columnas) para que deslizar de lado nunca se enrede; la portada ya no lleva las líneas `<<<` ni el chip circular.
- Las barras de desplazamiento y el desborde horizontal de la animación de pestañas ya no hacen saltar la pantalla al cambiar de pestaña.
- Ubicación: el estado es una píldora corta ("Compartiendo tu ubicación"), el botón de dejar de compartir va centrado y pide confirmación.
- "Mi grupo" solo es visible en Visado (en las demás el título queda solo para lectores de pantalla).

## Corredor ronda 3: cuenta, mapa, pasaporte fijo y recorrido completo (2026-11-18)
- La barra de arriba es una caja (logo, campana y @usuario) para que el título se distinga. Tocar el @usuario abre una hoja con la **foto grande**, el modo claro / oscuro y cerrar sesión; la campana abre una hoja con solo los dos interruptores.
- Los diálogos (sello nuevo, sello grande, cuenta, alertas) **bloquean el desplazamiento de la pantalla de atrás** (`lib/scrollLock.ts`, con contador para varios a la vez).
- Terminar todos los cruces muestra una tarjeta de celebración con los sellos, el total y un botón al pasaporte.
- Ubicación: el mapa ya no es fijo; botón **Centrar** que vuelve a encuadrar las bases (o el centro del campus). Banderas de las bases: gota azul marino con borde dorado y etiqueta blanca. Se quitó el texto: solo el botón de compartir.
- Pasaporte: tamaño fijo en todas las páginas (el cuerpo se desplaza por dentro), sin botones de página (solo deslizar, con los puntitos), página 1 sin datos repetidos, total de sellos en una insignia dorada, líneas de lectura centradas, sin la pista de tocar el sello y portada con más detalle.
- El ticket del próximo destino lleva el nombre arriba y, debajo, la foto y "Tu rival".

## Corredor: título blanco en Top, sello que espera, pasaporte con más estilo y botones nuevos (2026-11-18)
- Top: el mismo ticket de pasajero de Visado (sin el código de vuelo, con "En vivo") y una tarjeta blanca tipo pestaña de carpeta con el título "Los demás equipos".
- Al ganar un sello, la pantalla del sello **espera** a que la persona toque "Seguir" (antes se cerraba sola a los 4 s).
- Pasaporte: papel con las vetas del login, marco dorado, cinta de lámina arriba y celdas de identidad con filo dorado; se quitó la palabra "Passport" y la portada dice "Carrera 2710" centrado.
- Barra superior: campana y cuenta en azul marino con el avatar anillado en dorado; la barra del celular muestra solo el primer nombre. La campana ya no cambia de color según el sonido (era el verde de `.is-on` y el dorado al abrir, más el hover pegado en táctil): ahora siempre es azul marino, el estado se lee en el icono y en la lucecita (verde con sonido, dorada sin él) y abierta es dorada.

## Corredor: ticket de pasajero, Visado liviano, sellos grandes y pestañas flotantes (2026-11-18)
- La tarjeta de pasajero vuelve a ser un ticket (azul marino, muescas, talón con los puntos) y solo está en Visado. En Top vuelve el ticket de "Tu equipo" y abajo los demás equipos.
- La tarjeta del destino quedó más liviana: foto más baja, contra quién juegas con el marcador, las tres etapas en una fila y el sello en grande.
- En el pasaporte, tocar un sello lo abre grande en un diálogo (con las tres etapas); se dibuja fuera del librito porque su `perspective` atrapa los elementos fijos.
- El patrón de la entrada está detrás de todas las pestañas del corredor. Pestañas inferiores flotantes: pastilla azul marino con la activa en lámina dorada (también la usa la pantalla de la base).

## Pantalla del corredor (2026-11-18)
- Barra superior con el escudo completo y grande (antes la versión compacta de 30 px). Tarjeta principal: ahora muestra los **puntos** del equipo en lugar de "x de y destinos".
- Campana: el panel de ajustes se abre sobre la pantalla (se cierra tocando fuera, la X o Escape). El icono muestra el estado del sonido (campana sonando o tachada con punto) y se actualiza al instante. Se arregló una carrera: tocar el botón de "reactivar sonido" podía apagarlo, porque el toque ya había despertado el audio antes del clic.
- "Próximo destino" rehecho como pase de abordar en azul marino `#031d44` con muescas y talón (código y puerta).
- Pasaporte: la portada se ve cada vez que se abre la pestaña y se abre al tocarla. Las pestañas se deslizan al cambiar (hacia donde vas).
- Top: ya no repite la tarjeta del equipo (su nombre y puntos están arriba); lista todos los equipos con el propio marcado, sobre el patrón de la entrada.

## Login: mitad campus, mitad patrón, logo blanco con letras doradas (2026-11-18)
- La mitad de arriba vuelve a ser la foto del campus (esquinas redondeadas abajo) y la de abajo un patrón de mármol blanco con vetas doradas (`public/login-pattern.svg` y `login-pattern-dark.svg`, trazados vectoriales sin costura); en escritorio, foto a la izquierda y patrón a la derecha.
- Logo del login: escudo blanco (`crest-blanco.svg`) y nombre en lámina dorada. Solo "Gestión en vivo de Carrera" en amarillo.
- Modo oscuro del login con el azul `#031d44` (ticket y patrón de vetas en la misma familia).
- Login en modo oscuro: la foto del edificio al atardecer (`public/campus-noche.jpg`) reemplaza a la del campus de día; en modo claro sigue la de día.
- Ajustes del login: botón luna/sol sólido que cambia de color con el tema (azul marino en oscuro, blanco en claro; igual en celular y escritorio), tarjeta más arriba y "Gestión en vivo de Carrera" en blanco con una línea dorada encima.
- Botón luna/sol del login sólido (blanco sobre la foto, superficie en escritorio) y con hover sólido. Modo oscuro: tarjeta más clara que el fondo y patrón azul visible. Letras del logo y "Gestión en vivo de Carrera" en blanco; la contraseña vacía muestra puntitos.
- Tarjeta: la ruta (PUJ → 2710) en tres columnas centradas, y el código de barras y las líneas de lectura centrados; la segunda línea es aleatoria (`mrzRandom`). Sin scroll en 360x640, 390x844 ni 1440x900.

## Login como tarjeta de embarque, sin círculos de fondo (2026-11-18)
- Se quitaron las rosetas (círculos) de fondo en todas las pantallas.
- Login rehecho: foto a pantalla completa, sin la palabra "Pasaporte", y el formulario como tarjeta de embarque (PUJ → 2710, perforación, código de barras y líneas de lectura). En el celular cabe sin scroll (probado a 390x844 y 360x640); en PC, foto a la izquierda y tarjeta a la derecha.

## Logo nuevo: el escudo dorado (2026-11-18)
- Se eligió la opción A (escudo) y se mejoró: simétrico, trazado al doble de resolución y con versiones azul, blanca, dorada y compacta. **El ícono de la app no lleva el nombre**: escudo dorado sobre el azul de la app (192, 512, maskable, iPhone y favicon regenerados).
- Componente `Logo` nuevo (escudo compacto y nombre pintados con máscara, del color del lugar). Login con el logo de CarreApp arriba a la izquierda y **sin el escudo de la Universidad ni la brújula**; portada del pasaporte con el escudo dorado; menú del coordinador y barras de la app con el imagotipo.
- Se retiró la galería de seis logos y los archivos del escudo oficial. Archivos fuente en `docs/logo/final/`. El escudo es una reinterpretación: pendiente confirmar con la Universidad.

## Dos experiencias en un universo: el viaje y la torre de control (2026-11-18)
- **Concepto:** la Carrera como un viaje internacional. Cada grupo es un vuelo (`JV 200`…), cada base un destino con puerta y código de aeropuerto, y el pasaporte la prueba del viaje. Detalle en [Diseño](Diseno).
- **Corredores (viajeros):** el pasaporte tiene **portada** que se abre, **página de identidad** con equipo, vuelo y **mapa del recorrido** (posiciones reales de las bases), barra de progreso del viaje, itinerario y **páginas de sellos** con paso de página. Cada base tiene un **sello único** (foto en una tinta, nombre, código, símbolo del lugar, forma y composición). La pestaña *Visado* es la tarjeta del destino (foto grande, puerta, código, estado y las **tres etapas**) y el siguiente destino es una tarjeta de embarque.
- **El sello se gana al completar las tres etapas** (la base califica barra, pregunta y minijuego: el cruce termina). Antes se estampaba al llegar; cambió por pedido del nuevo concepto. La llegada confirmada ahora se muestra como "en puerta". No se tocó la lógica de validación ni la base de datos.
- **Coordinador (torre de control):** panel siempre oscuro con *Live Monitoring* (indicadores), *Flight Control* (tablero de vuelos), *Gate Management* (puertas), *Passport Verification* (matriz de sellos por vuelo), *Operations Log* (registro de llegadas, cruces terminados y avisos) y *Flight Radar* (mapa nocturno con barrido). Todo sale de datos reales; nada se simula.
- **Escudo oficial** de la Universidad (con sus proporciones) en la entrada, la portada del pasaporte y el menú del coordinador; **foto del campus** nueva en dos tamaños (1600 y 800 px).
- Sin cambios de base de datos, permisos ni autenticación; sin dependencias nuevas. Pruebas nuevas: `tests/unit/flight.test.ts` y `tests/static/torre.test.ts` (452 en total).

## Identidad "Visado": la app es un pasaporte (2026-11-18)
- **Qué es:** rediseño completo de la interfaz sobre una sola idea: papel de seguridad, portada azul con lámina dorada y **sellos que son las fotos de las bases**. Detalle en [Diseño](Diseno).
- **Entrada:** portada del pasaporte con la foto del campus (`public/campus.png`, 500 px: conviene reemplazarla por una de 1600 px o más), título en lámina y formulario en hoja de papel.
- **Corredor:** pestañas **Visado** (la base de la ronda como portada, con su sello y la cuenta del pasaporte arriba), **Pasaporte** (un sello por ronda, que reemplaza a *Ruta*) y **Top**. Al confirmarse la llegada con la app abierta, el sello cae en pantalla (momento del sello) y el teléfono vibra.
- **Base y coordinador:** cada base muestra su sello en *Mi base* y en *Bases*; el panel del coordinador es la "oficina de control" (portada azul con lámina en el menú, indicadores con trama).
- **Claro por defecto**, oscuro como "pasaporte de noche"; transiciones de página con View Transitions (con respaldo sin animación) y todo apagado con "reducir movimiento".
- **Sin cambios** de base de datos, lógica ni autenticación; sin dependencias ni fuentes nuevas. Pruebas nuevas: `tests/unit/stamp.test.ts` y `tests/static/visado.test.ts` (440 en total).
- Páginas de revisión en desarrollo: `/preview/runner-sello` y `/preview/sellos`.

## Hallazgos de la quinta ejecución del tester (2026-11-18)
- **Resultados antes de reiniciar:** *Finalizar Carrera* y *Desactivar* descargan un CSV con la clasificación y el detalle por cruce antes de borrar el avance (si no se puede leer, se pregunta antes de seguir); botón *Descargar resultados* en En vivo y en Puntajes. Nuevo `src/lib/results.ts` con pruebas.
- Pruebas nuevas del tester en `tests/db/qa-extra.test.ts` (Carrera de 20 grupos, calificación simultánea, 30 avisos a la vez, escalada de rol, reinicio). Total: 426 pruebas.
- `CLAUDE.md` al día (número de pruebas y vistas previas). Sin cambio: casillas de 22 px (el área tocable es la etiqueta de 44 px) y tabla ancha de `admin-forms` (se desplaza dentro de su contenedor).
- **Lectura de `matches`, `teams` y `bases` entre Carreras:** el hallazgo ya estaba resuelto por `0019`; no hace falta una `0021`. Se añadió una prueba que lo comprueba (corredor e inductor no leen nada de otra Carrera).

## Carrera de prueba con un usuario por grupo (2026-11-18)
- `carrera-de-prueba.xlsx` ahora trae **9 usuarios**: un corredor por grupo (`prueba.c1` … `prueba.c6`, el mismo que transmite el GPS) y 3 inductores, como en la Carrera real. Las pruebas (`simulacro.test.ts`, `bulk.test.ts`) se ajustaron a 9 usuarios.
- La guía [Prueba en vivo](Prueba-en-vivo) explica ahora los dos modos del coordinador (Preparación / En carrera) y que *Finalizar Carrera* reinicia el avance.

## Ajustes de las alertas, 2.ª ronda (2026-11-16)
- **Las notificaciones y el sonido son solo para los corredores** (son quienes deben apurarse). El coordinador y la base **mandan** los avisos: el coordinador desde Cruces y Mapa; la base con el botón *Apurar a los grupos* de su cruce actual. Los botones de activar sonido y notificaciones solo aparecen en la vista del corredor.
- El sonido de demora se repite **cada 30 segundos** (antes 10).
- **Error corregido en el envío:** la función `/api/push` fallaba con un error 500 del servidor y por eso no llegaba ninguna notificación; ahora carga la librería de forma segura y devuelve el motivo exacto del fallo.

## Bloque 8 — Carga masiva de toda la Carrera (2026-11-16)
**Hecho**
- **Cargar la Carrera desde un archivo** (Resumen): un solo documento de **Word (.docx)** o **Excel (.xlsx)** sirve para dejar lista una Carrera. Plantillas descargables en la misma pantalla (`public/plantillas/`); también hay una de solo personas en CSV.
- **Todo es opcional:** el archivo trae hasta seis secciones y se incluyen solo las que se necesiten (en Word cada sección es una tabla; en Excel, una hoja). La app reconoce cada tabla por los títulos de sus columnas.

| Sección | Columnas | Qué crea |
|---|---|---|
| Carrera | Dato · Valor | La Carrera (si es nueva queda en borrador) y su tiempo máximo general |
| Grupos | Nombre del grupo | Los grupos (sin foto) |
| Bases | Nombre de la base · Información · Pregunta 1, 2, 3 · Latitud · Longitud | Las bases con su información, preguntas y ubicación en el mapa (sin foto del lugar) |
| Personas | Nombre completo · Rol · Grupo o base · Usuario · GPS · Contraseña | Los usuarios, con su asignación a grupo o base y el corredor del GPS |
| Cruces | Ronda · Base · Grupo A · Grupo B | El cronograma |
| Tiempos | Desde · Hasta · Minutos | El tiempo máximo de cada tramo entre bases |

- **Vista previa con validación** antes de crear nada, por sección: datos que faltan, rol inválido, usuarios o personas repetidas, grupos o bases que no existen, **enfrentamientos repetidos**, un grupo en dos bases en la misma ronda, una base con dos cruces en una ronda, tramos repetidos o con minutos inválidos. También se revisa contra lo que ya existe en la Carrera. Solo se carga si todo está correcto.
- **Qué hace al cargar:** crea o reutiliza la Carrera, crea los grupos y bases que falten (también los que solo se nombran en Personas o Cruces), carga la información de las bases, crea los usuarios, los asigna, programa los cruces y guarda los tiempos.
- **Credenciales al final:** tabla con usuario y contraseña de cada persona, con *Copiar todo* y *Descargar CSV* (las contraseñas no se pueden consultar después).
- **Las fotos** de los grupos y de las bases se suben después en la app; el archivo no las incluye.
- Sin cambios de base de datos: usa `/api/users` y las reglas que ya existían.

**Verificado**
- Las plantillas reales de Word y Excel se leen completas (6 secciones, 0 errores) y la de CSV también; archivos con errores (enfrentamientos repetidos, grupos o bases inexistentes, rondas inválidas, tramos repetidos) se detectan con un mensaje claro.

**Pendiente**
- Probar la carga con el archivo real del comité y con ~60 usuarios.

## Ajustes tras el Bloque 9 (2026-11-15)
- **Registro de cambios por Carrera:** Puntajes mostraba el registro de todas las Carreras; ahora solo el de la Carrera elegida.
- **Usuarios por Carrera** (migración `0014`, aplicada el 2026-11-15): cada corredor e inductor pertenece a una Carrera; Usuarios, Grupos y Bases solo muestran los de la Carrera elegida y la carga masiva y el formulario crean usuarios ya asignados.
- **Desactivar la Carrera:** la base de datos y el botón funcionan (probado con permisos del coordinador); lo que faltaba era que corredores y bases lo notaran al instante (`events` en Realtime, también en `0014`).
- **Segunda ejecución del agente** (ver [Informe de pruebas](Informe-de-pruebas)): migración `0015` (aplicada el 2026-11-15): el registro de cambios guarda su Carrera y los inductores solo califican, confirman llegada o avisan en la Carrera activa; Usuarios no deja crear corredores o inductores sin Carrera.
- **Hallazgos menores corregidos:** el panel del coordinador escucha `events` en tiempo real; corredor y base no pierden la pantalla por un error de red; el aviso de usuario repetido explica que los nombres son únicos en todas las Carreras.
- **Tercera ejecución, P0 corregidos:** alerta de demora falsa para quien descansa una ronda (migración `0016`, aplicada el 2026-11-15); el perfil ya no se pierde con mala red (se reintenta y se guarda el último en el teléfono); activar y desactivar la Carrera piden confirmación.
- **Panel del coordinador en dos modos** (migración `0020`, aplicada el 2026-11-18): **Preparación** (crear la Carrera: pasos ordenados Grupos, Bases, Usuarios, Cruces y Activar, con su estado) y **En carrera** (solo lo que se mira mientras corre: En vivo, Puntajes y Mapa, sin nada para crear). El panel cambia solo de modo al activar o terminar la Carrera, y *En vivo* tiene el botón **Finalizar Carrera**. **Desactivar una Carrera reinicia todo su avance** (puntajes, llegadas, avisos, ubicaciones, registro de cambios) y conserva grupos, bases, usuarios y el cronograma.
- **Avisos que no se acumulan:** los avisos que ya cerraste no vuelven al recargar y solo se muestra el más reciente (cerrarlo cierra también los anteriores).
- **Notificaciones que siempre suenan:** cada aviso llega como una notificación nueva (etiqueta única) y antes se retiran las anteriores, para que cada una se comporte como la primera (antes, con una notificación sin quitar, la siguiente no sonaba o llegaba en bloque); duran 3 minutos en cola si el teléfono está lento y quedan en pantalla hasta leerlas; en la app, un aviso nuevo suena de inmediato aunque haya otro a la vista. **Límite:** el sonido de una notificación lo decide el teléfono (modo Concentración, silencio, notificaciones agrupadas); para no perder ninguna, dejar la app abierta con el sonido activado.
- **Ventanas emergentes bonitas:** todas las ventanas de confirmar o escribir un mensaje usan un diseño propio (tarjeta centrada en PC y hoja desde abajo en el celular, con icono, botones grandes y lista de lo que se va a enviar) en lugar de las del navegador.
- **Contraseñas chistosas:** las contraseñas sugeridas son dos palabras raras con letras por números (por ejemplo `D3lF1nZ4p4t0`), solo letras y números.
- **La campana** cambia de forma y se llena de oro mientras sus ajustes están abiertos, y *Cruces de tu base* muestra quién ganó cada ítem.
- **Pantallas por rol** (migración `0019`, aplicada el 2026-11-17): el corredor ya no ve puesto ni puntos de nadie (solo los suyos en *Top*), no tiene mapa de ruta y solo el usuario designado ve un mapa fijo para compartir ubicación; la base ya no ve ranking (equipos con foto y nombre) y recibe los avisos del coordinador con sonido; el coordinador ve el top 3 con marcos oro, plata y bronce, puede avisar a una base, el cronograma se arma a mano y un grupo necesita un solo usuario (pareja con usuario compartido). Los puntajes dejaron de ser legibles para quien no los necesita y cada Carrera es privada.
- **Eliminar Carrera** ahora borra **todo**: grupos, bases, cruces, puntajes, registro de cambios, avisos, ubicaciones, tiempos, fotos y usuarios; solo se puede con la Carrera desactivada (lo exige la base de datos). El menú *Preparar* del celular y las etiquetas del mapa (ya no se encimen) se corrigieron.
- **Ajustes de diseño tras la revisión** (migración `0018`, aplicada el 2026-11-17): nombre y @ junto a la foto o inicial en todas las cabeceras (menú de cuenta); la guía y las preguntas pasan a *Mi base*; el mapa de la base solo se abre al cambiar la ubicación; la campana de avisos recupera su tamaño (el relleno de los botones fantasma la aplastaba); *Después* con foto de la base y escudo del rival; entrada con textos nuevos y el logo legible en modo claro; foto de cada usuario desde *Usuarios*.
- **Rediseño "Marcador nocturno":** paleta nueva (azul noche, oro y papel cálido en modo claro), tarjeta azul destacada, cabecera del celular con un solo avatar y menú de cuenta, pestañas de vidrio, entrada partida en PC, En vivo con indicadores y la ronda como tabla, Carrera en dos columnas, **logo nuevo** (seis opciones en `/preview/logos`) y íconos de la app regenerados. Ver [Diseño](Diseno).
- **Modo claro / oscuro:** botón de sol / luna en todas las barras superiores; se guarda en el teléfono (ver [Diseño](Diseno)).
- **Eliminar Carrera** (Carrera > Eliminar esta Carrera): solo si está desactivada, escribiendo su nombre; borra grupos, bases, cruces, puntajes y tiempos, y opcionalmente a sus corredores e inductores. **Carrera de prueba** lista para cargar y guía de [Prueba en vivo](Prueba-en-vivo).
- **Mapa en vivo:** la posición de un grupo que lleva más de 1 hora sin actualizarse se quita del mapa (queda "Sin señal").
- **Tercera ejecución, resto de hallazgos corregidos** (migración `0017`, aplicada el 2026-11-15): alertas con la hora del servidor; el GPS recarga solo las posiciones (no toda la pantalla del coordinador); aviso de "sin conexión" y los datos se conservan ante un error de red; mensaje de entrada distinto si no hay red; cerrar sesión pide confirmación y quita las notificaciones del teléfono; Puntajes confirma antes de cambiar o borrar; recarga de teléfonos con retraso aleatorio; avisos con alcance y límite; auditoría sin ruido al borrar un inductor; comparación del secreto de push en tiempo constante; letra mínima de 12 px y mejor contraste.

## Bloque 9 — Pruebas y organización de las pantallas (2026-11-16)
**Hecho**
- **Suite de pruebas automáticas** (`npm test`, 263 pruebas, unos 12 s): lógica pura, funciones del servidor, contrato entre la app y el esquema, reglas de la base de datos y **una Carrera completa simulada** de punta a punta. Ver [Pruebas](Pruebas).
- **Agente de pruebas** `carreapp-tester` (`.claude/agents/`): ejecuta todo, simula Carreras y casos nuevos, revisa el diseño y la ubicación de la información, y entrega retroalimentación (qué está bien, qué falló, qué hacer). Ver [Informe de pruebas](Informe-de-pruebas) para la primera ejecución.
- **`CLAUDE.md`** con la arquitectura y las convenciones del proyecto, para quien continúe el trabajo.
- **Información reorganizada** por pantalla (ver [Pantallas](Pantallas)): el panel del coordinador se divide en *Durante la Carrera* (**En vivo**, Puntajes, Mapa) y *Preparación* (Carrera, Grupos, Bases, Cruces, Usuarios); el corredor y la base tienen cada cosa donde la necesitan en el momento.
- **Corregido gracias a las pruebas:** alertas de demora falsas para grupos que no caminan (migración `0013`), mapas Mapbox múltiples en Bases (riesgo de agotar WebGL), colores antiguos en la ruta del mapa, variables de entorno sin documentar y textos desactualizados.

**Pendiente**
- (hecho) `0013` aplicada el 2026-11-15.
- Simulacro con teléfonos reales (sonido y notificaciones en iPhone, GPS, red de la Javeriana) y limpieza de los datos de prueba antes de la Carrera real.

## Mejoras de las alertas (2026-11-15)
**Corregido**
- **Sonido que no sonaba en tiempo real o dejaba de sonar:** el teléfono duerme el audio al bloquearse o al reabrir la app. Ahora cualquier toque en la app lo despierta, el botón avisa "Toca aquí para reactivar el sonido" cuando está dormido, y los avisos del coordinador se consultan también cada 10 segundos y al volver a la app (el bloqueo corta la conexión en vivo).
- **Repetición:** mientras dure una demora, la alerta suena **cada 10 segundos** (corredor, base y coordinador). El aviso manual suena cada 10 segundos durante su primer minuto.

**Nuevo**
- **Notificaciones push:** llegan con el teléfono bloqueado o la app cerrada. Las manda la base de datos (revisión cada 30 s) a través de `/api/push`; cada persona las activa con un botón (en iPhone, con la app instalada en la pantalla de inicio). Ver [Despliegue y configuración](Despliegue-y-configuracion).
- **Tiempo por tramo:** el recorrido entre bases no es igual, así que cada tramo del cronograma puede tener su tiempo máximo (Resumen > Tiempo de traslado por tramo). Hay un botón que lo calcula con el mapa (caminando x1,5) y se puede ajustar; los tramos vacíos usan el tiempo general.

**Pendiente**
- Aplicar `0011` y `push_setup.sql`, cargar las claves en Vercel y probar con teléfonos reales (bloqueados) en el simulacro.

## Bloque 7 — Alertas de demora (2026-11-15)
**Hecho**
- **Tiempo máximo de traslado** configurable por el coordinador (Resumen > Alertas de demora; por defecto 10 min).
- **Alerta automática:** un grupo está "en demora" cuando pasó ese tiempo desde que terminó su cruce anterior y la base aún no confirmó que llegaron ambos. Se calcula en cada teléfono con los datos compartidos (no necesita un servidor).
  - **Corredor:** aviso rojo con los minutos y la base a la que debe ir, más sonido.
  - **Base:** aviso con los grupos que están en demora en su cruce, más sonido.
  - **Coordinador:** panel *Demoras en el traslado* en Cruces y en Mapa, con los minutos de cada grupo y, si comparte GPS, a qué distancia está de la base.
- **Aviso manual:** botón *Avisar* en la demora y campana en cada cruce; el coordinador escribe (o acepta) un mensaje que reciben al instante los corredores de los dos grupos y la base de ese cruce.
- **Sonido y vibración:** hay que activar el sonido con un botón (iPhone y navegadores exigen un toque primero). Suena una vez al aparecer una alerta y se repite cada 3 minutos mientras siga la demora.

**Límite conocido**
- Los avisos suenan y se ven **con la app abierta**. Una notificación con la app cerrada (web push) exigiría un servidor de notificaciones y claves propias; queda como mejora opcional.

**Pendiente**
- Aplicar `0010` y probar con teléfonos reales en el simulacro.

## Rediseño visual (2026-11-15)
**Hecho**
- **Nuevo logo:** una C dorada con una aguja de brújula azul dentro, sobre azul noche (elegido entre 16 propuestas). Reemplaza al anterior en el icono de la app, el favicon y todas las pantallas.
- **Nueva identidad visual:** paleta azul noche + dorado, tipografía Archivo (titulares condensados) y componentes coherentes; ver [Diseño](Diseno).
- **Sin emojis:** iconos SVG de línea (Lucide) en pestañas, botones y avisos; los grupos sin foto muestran sus iniciales.
- **Pantallas rehechas:** login, corredor (marcador en vivo con puesto y puntos, ronda, ruta y top), base (marcador del cruce, elección del ganador por escudo), panel del coordinador (menú lateral en computador con marca y usuario; barra superior en celular) y mapa con marcadores nuevos.
- **Corrección de choques:** el selector de rondas ya no se amontona en celular, las filas de cruces separan base, grupos y estado, y el panel ocupa todo el ancho en computador.
- Página `/preview/<pantalla>` (solo desarrollo) para revisar el diseño con datos de ejemplo en celular y computador.

**Pendiente**
- Probar el nuevo diseño en iPhone real durante el simulacro.

## Bloque 6 — Mapa 3D y GPS (2026-11-15)
**Hecho**
- **Mapa 3D con Mapbox** (estilo *Standard*: edificios en 3D, inclinado, centrado en la Javeriana). Se carga solo cuando una pantalla lo usa (no pesa en el resto de la app).
- **Ubicación de las bases:** el coordinador (o la propia base, si se mueve) toca el mapa o usa su ubicación actual para fijar dónde está.
- **Mapa en vivo del coordinador** (pestaña *Mapa*): bases y grupos; cada grupo se mueve con la ubicación del corredor designado, con "hace X min" y alerta en rojo si pasan más de 2 minutos sin señal.
- **Corredor, pestaña Mapa:** ruta a pie a la siguiente base con distancia, tiempo e indicaciones paso a paso en español. Todos pueden usarla (su posición queda en su teléfono); **solo el designado** comparte además su ubicación con el coordinador (cada 30 s), con la pantalla encendida (*Wake Lock*) y la compartición sigue aunque cambie de pestaña.
- Variable `VITE_MAPBOX_TOKEN` (token público de Mapbox restringido por URL).

**Pendiente**
- Probar con teléfonos reales en el campus (migración `0009` aplicada y token de Mapbox cargado).

## Ajustes al Bloque 5 (2026-11-15)
- **Barra de navegación inferior** en celular. **Corredor:** barra de estado siempre visible con puesto y puntos en vivo, y pestañas *Ronda* (ronda actual, rival y lo que la base ha calificado ítem por ítem, más la última ronda terminada), *Ruta* y *Top*. **Base:** pestañas *Mi base* (foto, información y preguntas), *Ronda* (actual y próxima), *Top* y *Terminados*.
- **Información de la base privada:** el corredor ya no la ve, y tampoco puede leerla de la base de datos (migración `0008`).
- **Tiempo real más robusto en iPhone:** además del tiempo real, la app se refresca al volver al primer plano, al recuperar conexión y cada 20 segundos (el iPhone suspende las conexiones al bloquear la pantalla).

## Bloque 5 — Ranking en vivo y vista del corredor (2026-11-15)
**Hecho**
- **Vista del corredor** (`/corredor`): su grupo con foto, **puesto y puntos**; tarjeta de **su siguiente base** (foto de dónde queda, información y rival con foto) que pasa a *En juego* cuando la base confirma la llegada; **Top equipos** con su grupo resaltado; y **Tu ruta** ronda a ronda (base, rival, resultado, o *Descansas*).
- **Ranking en vivo** (componente compartido `Ranking`): se actualiza solo cuando llegan puntajes, cambian los cruces o se mueve una base. Los grupos con los mismos puntos comparten puesto. También aparece (plegable) en la vista de la base y en Puntajes del coordinador.
- Sin cambios de base de datos: usa la vista `team_standings` y las lecturas ya permitidas.

**Pendiente de validar**
- Probar con un usuario corredor real (iPhone) durante el simulacro.

## Ajustes al Bloque 4 (2026-11-15)
- **Llegada de los grupos:** la base ve el botón *Ya llegaron ambos grupos*; al confirmarlo el cruce pasa a **En juego** en el panel del coordinador (con la hora) y recién ahí puede calificar (`0007`).
- **Foto de la base editable** por sus inductores (la base puede moverse por lluvia).
- **Próxima ronda:** la base ve un adelanto del siguiente cruce (grupo A vs grupo B).
- **Cruces y Puntajes por ronda:** el coordinador ve una ronda a la vez, con botones *Anterior* y *Siguiente ronda* y cuántos cruces van terminados; empieza en la ronda en curso. Hay una casilla para ver todas.
- **Ítems invalidados:** si no se alcanza a hacer una barra, pregunta o minijuego, **solo el coordinador** lo marca como invalidado en Puntajes (incluso antes de esa ronda). Nadie suma, la base lo ve bloqueado y solo califica lo que queda; el cruce termina cuando sus 3 ítems están puntuados o invalidados (migración `0006`).
- **Tiempo real:** el panel del coordinador (Puntajes y Cruces) y la vista de la base se actualizan solos cuando llega un puntaje, sin recargar.
- **Solo la ronda en curso:** la base ve únicamente el cruce actual; al completar los 3 ítems aparece el siguiente. Los terminados quedan en un historial de solo lectura. La regla también está en la base de datos (`0005`); el coordinador puede puntuar fuera de orden.

## Bloque 4 — Vista de base y puntajes (2026-11-15)
**Hecho**
- **Vista de la base** (`/base`): foto del lugar, información y 3 preguntas, y los cruces de su base. El cruce actual aparece primero, con las fotos de los dos grupos y el marcador.
- Cada ítem (barra, pregunta, minijuego) se marca con dos botones grandes (uno por grupo; **no hay empates por ítem**). Se pueden enviar varios ítems juntos y la app pide confirmación porque **solo el coordinador puede corregir** después.
- Los ítems ya enviados quedan bloqueados; si otro inductor de la misma base ya registró uno, la pantalla se actualiza sola (tiempo real).
- **Admin > Puntajes:** ranking, corrección o borrado de cualquier puntaje y **registro de cambios** (quién, qué, antes y después, cuándo).
- Sin cambios de base de datos: usa las reglas y la auditoría de `0001`.

**Verificado**
- Probado en Postgres en memoria: una base solo inserta puntajes de su cruce, no puede editar ni duplicar, el envío de varios ítems funcionan, y las correcciones del admin quedan en la auditoría.

## Bloque 3 — Cruces y rotación (2026-11-15)
**Hecho**
- Pantalla **Cruces**: rondas con base y dos grupos por cruce. Los selectores ya excluyen grupos ocupados en la ronda y rivales que ya se enfrentaron; la base de datos valida igual (no repetir parejas, un grupo por ronda, una base por ronda).
- **Generador automático** (método de todos contra todos): propone rondas sin repetir rivales y rota las bases; se revisa antes de guardar y se puede ajustar a mano.
- **Revisión del cronograma**: grupos que descansan, repetición de bases, parejas programadas.
- Regla **mínimo 2 corredores por grupo** para activar la Carrera.
- Corrección: un inductor ya no puede asignarse a dos bases de la misma Carrera (ni un corredor a dos grupos) — migración `0003`.
- Login: botón para ver u ocultar la contraseña.

## Bloque 2 — Panel del coordinador (2026-11-15)
**Hecho**
- Panel adaptable: menú lateral en computador y pestañas abajo en celular. Secciones: Resumen, Grupos, Bases, Usuarios.
- Carreras: crear y activar; la activación se bloquea si falta algo (regla en la base de datos, migración `0002`).
- Grupos: nombre, foto, corredores y cuál transmite el GPS (solo uno por grupo).
- Bases: nombre, foto del lugar, información, 3 preguntas e inductores asignados.
- Usuarios: crear con contraseña sugerida copiable, cambiar contraseña y eliminar (vía `/api/users`).
- Las fotos se reducen en el navegador a 1000 px antes de subirse.
- El login acepta también `usuario@carreapp.test`.

**Pendiente**
- Probar en producción con datos reales (migración `0002` ya aplicada).

## Bloque 1 — Modelo de datos, autenticación y permisos (2026-11-15)
**Hecho**
- Esquema SQL completo con reglas de negocio, auditoría y RLS ([Registro SQL](Registro-SQL), 0001).
- Login por **usuario y contraseña** (internamente `usuario@carreapp.test`), tres rutas protegidas por rol: `/admin`, `/base`, `/corredor`.
- Endpoint `/api/users` (crear, cambiar contraseña, eliminar) restringido a admin.
- **Tema oscuro** y estilo para exteriores (botones y campos grandes, contraste alto).
- Migración aplicada en Supabase y primer admin creado.

**Verificado**
- SQL probado en Postgres en memoria: reglas anti-repetición, permisos por base y auditoría.
- La app compila y pasa el lint.

**Validado en producción**
- Login real con el admin.
- `/api/users` desplegado con `SUPABASE_SERVICE_ROLE_KEY` en Vercel.

## Bloque 0 — Esqueleto y prueba de red (2026-11-14)
**Hecho**
- Proyecto Vite + React + TypeScript como PWA (manifest, iconos, service worker).
- Cliente de Supabase por variables de entorno.
- Página de diagnóstico: conectividad, instalación, notificaciones y ubicación.
- Despliegue en Vercel conectado a GitHub (deploy en cada push).
- Logo de CarreApp como icono de la app, favicon y encabezado.

**Resultados de las pruebas de campo**
- La red de la Javeriana (wifi y datos móviles) alcanza Vercel y Supabase.
- Instalación en iPhone y ubicación funcionan. Las notificaciones se piden más adelante (Bloque 7), con un botón explícito, porque iOS exige un gesto del usuario.

## Decisiones de diseño y alcance (previas al código)
- Referencia visual: sitio de la Carrera anterior (tarjetas con foto para bases y equipos, ranking con puesto y puntos, tema oscuro).
- Requisito de las bases: **foto del lugar, información que se da y 3 posibles preguntas**.
- El coordinador define cruces y rotación; la app valida que **no se repitan enfrentamientos**.
- Solo el coordinador corrige puntajes ya enviados.
- Alerta de demora: tiempo máximo de traslado configurable por el admin, más aviso manual (Bloque 7).
- Fecha objetivo: **20 de enero** (próxima Carrera).

## El cierre para bases y coordi, y las medallas por puesto (2027-01-02)

* La medalla del puesto es de oro para el primero, de plata para el segundo y de bronce para el tercero; del cuarto en adelante sigue la dorada de siempre.
* El podio se pinta en oro, plata y bronce; los grupos empatados comparten escalón.
* La base ya no ve «Puesto por anunciar»: su medalla dice cuántos grupos recibió (dos por ronda, según sus sellos), con el nombre de la base y sus rondas. El podio aparece en una tira cuando se anuncian los resultados.
* El coordi ve «Coordinaste 2710» y, al anunciar, «Coordinaste N grupos» con el podio.
* El PDF dibuja lo mismo. No necesita migración. En `/preview/pasaporte-corredor?puesto=1` (o 2, 7) se ve cada medalla.

## El sello cortado en el iPhone y la placa de espera (2027-01-02)

* En iPhone el sello decía «PORTANTE ES SERVIRLE»: Safari no respeta el `textLength` que comprimía la frase sobre el arco, y lo que no cabía se perdía. Ahora cada letra tiene su propio lugar en el círculo y no depende del teléfono.
* «Resultados por anunciar» deja de parecer un botón: es una placa dorada con un reloj de arena y la línea «Se revelan al cerrar la Carrera» (en teléfonos bajos, solo el título). El PDF dibuja la misma.
* El pasaporte termina en «Páginas para tus próximas inducciones»: se quitó la hoja vacía que quedaba después (el PDF ya terminaba ahí).
