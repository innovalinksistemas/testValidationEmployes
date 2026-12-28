-- Actualiza la cédula de cada empleado buscándolo por su nombre.
-- Contiene datos personales: no subir a un repositorio público o compartido.
-- Encuentra el nombre como "APELLIDOS, NOMBRE" o como "NOMBRE APELLIDOS".
-- El resultado muestra primero los casos por revisar; si no hay, todas las filas dicen "Actualizado".
with datos (nombre, cedula) as (
  values
    ('ACUÑA RUIZ, OLDEMAR', '206250775'),
    ('AGUERO UMAÑA, NORDICK', '209050786'),
    ('ALFARO HURTADO, JAIRO', '155816012628'),
    ('ALVARADO ARAYA, ALEJANDRO', '114460389'),
    ('ARAYA BERMUDEZ, FABIAN FRANCISCO', '208030625'),
    ('ARAYA MONTERO, EDGAR', '401360850'),
    ('ARIAS FREIRE, CAMILA', '207160524'),
    ('ARIAS RODRIGUEZ, ANGELI', '208610874'),
    ('BENAVIDES TORREZ, ELVIN', '801380210'),
    ('BLANCO VARGAS, ERICK', '206620356'),
    ('BRENES VALVERDE, KENDERSON', '208710926'),
    ('CALVO VEGA, CRISTINA', '208090585'),
    ('CARDENAS ZELAYA, ROGER', '155824463208'),
    ('CHACON MARTINEZ, DENIS', '155807770901'),
    ('CORDERO JIMENEZ, RANDALL', '109420745'),
    ('CRUZ BRAVO, ESTEBAN ALONSO', '208340709'),
    ('CRUZ GONZALEZ, BIANCA', '119420079'),
    ('DIAZ ALVAREZ, STEVEN', '207320453'),
    ('FERNANDEZ PORRAS, JUAN CARLOS', '205570106'),
    ('FLORES SALAZAR, GUSTAVO', '205690095'),
    ('FLORES SUAREZ, ARACELLY', '206140463'),
    ('GARRO DIAZ, ARLEN MARTIN', '112730204'),
    ('GONZALEZ ALVARADO, EDUERTH', '502980423'),
    ('GONZALEZ CENTENO, JENNIFER', '208130717'),
    ('GONZALEZ JIMENEZ, RODRIGO', '207270282'),
    ('GONZALEZ OCAMPO, MARTHA ELENA', '207690572'),
    ('GONZALEZ VARGAS, JEFFERSON', '208550115'),
    ('HERNANDEZ CRUZ, YANDER', '208790579'),
    ('HERRERA SANCHEZ, ANDREY', '208010390'),
    ('JIMENEZ CERDAS, BRIAN JESUS', '207950540'),
    ('LAGUNA CHAVARRIA, LESLIE', '209050528'),
    ('LEIVA ACUÑA, BRAYAN', '208830445'),
    ('LEON AGUILAR, OSCAR', '108980902'),
    ('LOPEZ VALENCIANO, ALBERT GERARDO', '206190240'),
    ('MARCHENA LORIA, YAMILETH', '207630310'),
    ('MARTINEZ GARCIA, LESTER', '0155816366203'),
    ('MARTINEZ GUADAMUZ, SOFIA', '0155849360600'),
    ('MEJIAS SAMBRANO, SEBASTIAN', '208620136'),
    ('MENDOZA PINEDA, ADELITA', '113260560'),
    ('MONTENEGRO ROCHA, LEIDY', '209070543'),
    ('MORA ANCHIA, JAFETH', '116660247'),
    ('MORALES CHUAP, CRISTIANA VERONICA', '701420186'),
    ('MUÑOZ ALVARADO, CEDRIC JOSE', '108740411'),
    ('PACHECO RIVERA, EDUARDO', '117320456'),
    ('PADILLA MADRIGAL, JIMENA', '605310635'),
    ('PEÑARANDA BARRANTES, KAROL', '205200242'),
    ('QUESADA BENAVIDES, DEMOSTENES', '203700921'),
    ('RAMIREZ LOPEZ, JHONDER', '204980550'),
    ('RAMIREZ LOPEZ, GREYSI', '0155852043930'),
    ('RETANA GAP, CARLOS ALBERTO', '602880194'),
    ('RIVERA ROBLES, NAZARETH', '208630059'),
    ('RODRIGUEZ GONZALEZ, JOSE RAUL', '206800345'),
    ('RODRIGUEZ ROBLES, ALVARO', '155824836728'),
    ('SALAZAR MURILLO, BRIAN ARNULFO', '208410768'),
    ('SANTAMARIA VARGAS, MARIA ANGELA', '206830481'),
    ('SEGURA LIZANO, CESAR GERARDO', '205170858'),
    ('SEGURA REYES, CARLOS', '207800603'),
    ('SEQUEIRA LEDEZMA, EFREN', '206880893'),
    ('SOLIS TORRES, ROSA IRIS', '204590901'),
    ('VALLADARES COREA, KIMBERLY', '207070807'),
    ('VARGAS QUESADA, WINSTON', '402770462'),
    ('VASQUEZ SANCHEZ, MAURICIO GERARDO', '204910564'),
    ('VILLALOBOS MOJICA, MARIA GUADALUPE', '208250788'),
    ('VILLALOBOS ROJAS, FRANCISCO', '106520136'),
    ('VILLEGAS ROJAS, WILLIAM', '602430721')
),
lista as (
  select nombre, cedula, upper(regexp_replace(regexp_replace(btrim(nombre), '^([^,]+?)\s*,\s*(.+)$', '\2 \1'), '\s+', ' ', 'g')) as clave from datos
),
actuales as (
  select nombre, cedula, upper(regexp_replace(regexp_replace(btrim(nombre), '^([^,]+?)\s*,\s*(.+)$', '\2 \1'), '\s+', ' ', 'g')) as clave from public.empleados
),
actualizados as (
  update public.empleados e
  set cedula = l.cedula
  from lista l
  join actuales a on a.clave = l.clave
  where e.cedula = a.cedula
  returning e.cedula
)
select
  case
    when a.clave is null then '1. No existe en la tabla'
    when l.clave is null then '2. Sin cédula en la lista'
    else 'Actualizado'
  end as resultado,
  coalesce(a.nombre, l.nombre) as empleado,
  a.cedula as cedula_anterior,
  l.cedula as cedula_nueva
from lista l
full join actuales a on a.clave = l.clave
order by 1, 2;
