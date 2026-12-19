import type { SessionType, TranslationsBundle } from './types';

export const DEFAULT_TRANSLATIONS: TranslationsBundle = {
  _config: {
    default: 'es',
    languages: {
      es: {
        label: 'Castellano',
        flag: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Bandera_de_Castilla.svg/960px-Bandera_de_Castilla.svg.png',
      },
      ca: {
        label: 'Català',
        flag: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Flag_of_Catalonia.svg/1280px-Flag_of_Catalonia.svg.png',
      },
      ext: {
        label: 'Estremeñu',
        flag: 'https://upload.wikimedia.org/wikipedia/commons/0/0f/Flag_of_Extremadura%2C_Spain.svg',
      },
    },
  },

  /* --- APP SHELL & AUTH --- */
  app_title: {
    es: 'LA CARRERA MÁS SURREALIST',
    ca: 'LA CURSA MÉS SURREALIST',
    ext: 'LA CARRERA MÁS SURREALIST',
  },
  app_tagline: {
    es: 'Porra de Fórmula 1 con ligas públicas y privadas, parque cerrado y puntuación oficial de OpenF1.',
    ca: "Porra de Fórmula 1 amb lligues públiques i privades, parc tancat i puntuació oficial d'OpenF1.",
    ext: "Porra de Fórmula 1 con ligas públicas y privás, parqui cerrau y puntuación oficial d'OpenF1.",
  },
  panel_title: { es: 'Panel de control', ca: 'Panell de control', ext: 'Panel de control' },
  code_label: { es: 'Código', ca: 'Codi', ext: 'Códigu' },
  data_source: {
    es: 'Datos oficiales de OpenF1.',
    ca: "Dades oficials d'OpenF1.",
    ext: "Datus oficialis d'OpenF1.",
  },
  season_label: { es: 'Temporada', ca: 'Temporada', ext: 'Temporá' },
  season_upper: { es: 'TEMPORADA {year}', ca: 'TEMPORADA {year}', ext: 'TEMPORÁ {year}' },
  season_year: { es: 'Temporada {year}', ca: 'Temporada {year}', ext: 'Temporá {year}' },
  connecting_paddock: {
    es: 'Conectando con el paddock...',
    ca: 'Connectant amb el pàdoc...',
    ext: 'Conetandu con el paddock...',
  },
  loading_telemetry: {
    es: 'Cargando telemetría F1...',
    ca: 'Carregant telemetria F1...',
    ext: 'Cargandu telemetría F1...',
  },
  demo_mode_notice: {
    es: 'Modo demo local activo (sin .env de Firebase).',
    ca: 'Mode demo local actiu (sense .env de Firebase).',
    ext: 'Modu demo local ativu (sin .env de Firebase).',
  },
  demo_ribbon_title: { es: 'Modo demo local', ca: 'Mode demo local', ext: 'Modu demo local' },
  demo_ribbon_text: {
    es: 'Todo funciona en tu navegador. Añade tu .env de Firebase Spark para activar producción.',
    ca: 'Tot funciona al teu navegador. Afegeix el teu .env de Firebase Spark per activar producció.',
    ext: 'To funciona en tu navegaol. Añadi tu .env de Firebase Spark pa atival produción.',
  },
  demo_simulate_signup: {
    es: 'Simular registro nuevo (código 3 letras)',
    ca: 'Simular registre nou (codi de 3 lletres)',
    ext: 'Simulal registru nuevu (códigu de 3 letras)',
  },
  invite_detected: {
    es: 'Invitación detectada: {code}. Inicia sesión con Google para unirte.',
    ca: 'Invitació detectada: {code}. Inicia sessió amb Google per unir-t’hi.',
    ext: 'Invitación detetá: {code}. Inicia sesión con Google pa uniti.',
  },
  invite_not_found: {
    es: 'Código de invitación "{code}" no encontrado.',
    ca: 'Codi d’invitació "{code}" no trobat.',
    ext: 'Códigu d’invitación "{code}" no topau.',
  },
  joined_league_banner: {
    es: '🏁 ¡Te has unido a "{name}"!',
    ca: '🏁 T’has unit a "{name}"!',
    ext: '🏁 ¡T’has uníu a "{name}"!',
  },
  google_login_error: {
    es: 'Error al iniciar sesión con Google.',
    ca: 'Error en iniciar sessió amb Google.',
    ext: 'Error al inicial sesión con Google.',
  },
  edit_pilot_code_title: {
    es: 'Editar código de piloto',
    ca: 'Editar codi de pilot',
    ext: 'Edital códigu de pilotu',
  },
  close_btn: { es: 'Cerrar', ca: 'Tancar', ext: 'Cerral' },
  cancel_btn: { es: 'Cancelar', ca: 'Cancel·lar', ext: 'Cancelal' },
  login_google: { es: 'Salir a pista con Google', ca: 'Sortir a pista amb Google', ext: 'Salil a pista con Google' },
  enter_guest: { es: 'Entrar al paddock como invitado', ca: 'Entrar al pàdoc com a convidat', ext: 'Entral al paddock comu invitau' },
  logout: { es: 'Entrar al box', ca: 'Entrar a boxs', ext: 'Entral al box' },
  err_signin_league_first: {
    es: 'Inicia sesión y elige una liga.',
    ca: 'Inicia sessió i tria una lliga.',
    ext: 'Inicia sesión y eligi una liga.',
  },
  err_select_league_first: {
    es: 'Selecciona una liga primero.',
    ca: 'Selecciona una lliga primer.',
    ext: 'Seleciona una liga primeru.',
  },
  err_no_league_with_code: {
    es: 'No existe ninguna liga con el código "{code}".',
    ca: 'No existeix cap lliga amb el codi "{code}".',
    ext: 'No esisti ninguna liga con el códigu "{code}".',
  },
  err_league_not_found: {
    es: 'Liga no encontrada.',
    ca: 'Lliga no trobada.',
    ext: 'Liga no topá.',
  },
  err_league_full: {
    es: 'Esta liga está completa ({count}/{max} pilotos).',
    ca: 'Aquesta lliga està completa ({count}/{max} pilots).',
    ext: 'Esta liga está completa ({count}/{max} pilotus).',
  },
  err_csv_empty: {
    es: 'El archivo CSV está vacío.',
    ca: "L'arxiu CSV està buit.",
    ext: 'El archivu CSV está vacíu.',
  },

  /* --- NAVIGATION TABS --- */
  tab_submit: { es: 'Enviar pronóstico', ca: 'Enviar pronòstic', ext: 'Envial pronósticu' },
  tab_standings: { es: 'Clasificación', ca: 'Classificació', ext: 'Clasificación' },
  tab_global: { es: 'Global', ca: 'Global', ext: 'Global' },
  tab_evolution: { es: 'Evolución', ca: 'Evolució', ext: 'Evolución' },
  tab_h2h: { es: 'Cara a cara', ca: 'Cara a cara', ext: 'Cara a cara' },
  tab_awards: { es: 'Premios', ca: 'Premis', ext: 'Premius' },
  tab_heatmap: { es: 'Heatmap', ca: 'Mapa de calor', ext: 'Mapa de calol' },
  tab_history: { es: 'Historial', ca: 'Historial', ext: 'Estorial' },
  tab_rules: { es: 'Reglamento', ca: 'Reglament', ext: 'Reglamentu' },
  tab_leagues: { es: 'Ligas', ca: 'Lligues', ext: 'Ligas' },
  tab_palmares: { es: 'Palmarés', ca: 'Palmarès', ext: 'Palmarés' },
  tab_admin: { es: 'Dirección FIA', ca: 'Direcció FIA', ext: 'Direción FIA' },

  /* --- SESSIONS & POSITIONS --- */
  new_porra: { es: 'Nueva porra', ca: 'Nova porra', ext: 'Nueva porra' },
  gp_label: { es: 'Gran premio', ca: 'Gran premi', ext: 'Gran premiu' },
  session_label: { es: 'Sesión', ca: 'Sessió', ext: 'Sesión' },
  session_sprint_quali: {
    es: 'Clasificación del esprint',
    ca: "Classificació de l'esprint",
    ext: 'Clasificación del esprint',
  },
  session_sprint: { es: 'Esprint', ca: 'Esprint', ext: 'Esprint' },
  session_quali: { es: 'Clasificación', ca: 'Classificació', ext: 'Clasificación' },
  session_race: { es: 'Carrera', ca: 'Cursa', ext: 'Carrera' },
  top5_label: { es: 'Top-5', ca: 'Top-5', ext: 'Top-5' },
  pos_1: { es: '1º', ca: '1r', ext: '1u' },
  pos_2: { es: '2º', ca: '2n', ext: '2u' },
  pos_3: { es: '3º', ca: '3r', ext: '3u' },
  pos_4: { es: '4º', ca: '4t', ext: '4u' },
  pos_5: { es: '5º', ca: '5è', ext: '5u' },
  extras_label: { es: 'Extras de carrera', ca: 'Extres de cursa', ext: 'Estras de carrera' },
  fast_lap: { es: 'Vuelta rápida', ca: 'Volta ràpida', ext: 'Güelta rápida' },
  mazepin_prize: { es: 'Premio Mazepin', ca: 'Premi Mazepin', ext: 'Premiu Mazepin' },
  submit_btn: { es: 'ENVIAR PORRA', ca: 'ENVIAR PORRA', ext: 'ENVIAL PORRA' },
  update_btn: { es: 'ACTUALIZAR PORRA', ca: 'ACTUALITZAR PORRA', ext: 'ATUALIZAL PORRA' },
  submit_btn_multi: {
    es: 'ENVIAR PORRA ({count} LIGAS)',
    ca: 'ENVIAR PORRA ({count} LLIGUES)',
    ext: 'ENVIAL PORRA ({count} LIGAS)',
  },
  submitting_btn: { es: 'Enviando...', ca: 'Enviant...', ext: 'Enviandu...' },
  multi_league_target_label: {
    es: 'Enviar a ligas ({selected}/{total})',
    ca: 'Enviar a lligues ({selected}/{total})',
    ext: 'Envial a ligas ({selected}/{total})',
  },
  multi_league_all_btn: { es: 'Todas', ca: 'Totes', ext: 'Toas' },
  multi_league_only_active_btn: { es: 'Solo activa', ca: 'Només activa', ext: 'Namás ativa' },
  notify_multi_all_ok: {
    es: 'Porra enviada a {count} ligas.',
    ca: 'Porra enviada a {count} lligues.',
    ext: 'Porra enviá a {count} ligas.',
  },
  notify_multi_partial: {
    es: 'Enviada a {ok}/{total} ligas. Incidencias: {errors}',
    ca: 'Enviada a {ok}/{total} lligues. Incidències: {errors}',
    ext: 'Enviá a {ok}/{total} ligas. Incidencias: {errors}',
  },

  /* --- ONBOARDING / PROFILE MODAL --- */
  profile_edit_title: {
    es: 'Editar perfil de piloto',
    ca: 'Editar perfil de pilot',
    ext: 'Edital perfil de pilotu',
  },
  profile_setup_title: {
    es: 'Configura tu código de piloto',
    ca: 'Configura el teu codi de pilot',
    ext: 'Configura tu códigu de pilotu',
  },
  profile_code_label: {
    es: 'Código de piloto (3 letras mayúsculas)',
    ca: 'Codi de pilot (3 lletres majúscules)',
    ext: 'Códigu de pilotu (3 letras mayúsculas)',
  },
  profile_preview: { es: 'Vista previa:', ca: 'Vista prèvia:', ext: 'Vista previa:' },
  profile_code_help: {
    es: 'Tu acceso sigue siendo Google; este código te identifica en todas las ligas y es único para cada piloto.',
    ca: "El teu accés continua sent Google; aquest codi t'identifica a totes les lligues i és únic per a cada pilot.",
    ext: "Tu acesu sigui siendu Google; esti códigu t'identifica en toas las ligas y es únicu pa cá pilotu.",
  },
  profile_name_label: { es: 'Nombre visible', ca: 'Nom visible', ext: 'Nombri visibli' },
  profile_color_label: { es: 'Color', ca: 'Color', ext: 'Colol' },
  profile_code_invalid: {
    es: 'Introduce exactamente 3 letras mayúsculas (A-Z, Ñ).',
    ca: 'Introdueix exactament 3 lletres majúscules (A-Z, Ñ).',
    ext: 'Meti esatamenti 3 letras mayúsculas (A-Z, Ñ).',
  },
  err_pilot_code_taken: {
    es: 'El código {code} ya está en uso por otro piloto. Elige otro.',
    ca: 'El codi {code} ja el fa servir un altre pilot. Tria’n un altre.',
    ext: 'El códigu {code} ya lo gasta otru pilotu. Eligi otru.',
  },
  profile_code_available: {
    es: 'Código disponible',
    ca: 'Codi disponible',
    ext: 'Códigu disponibli',
  },
  profile_save_error: {
    es: 'No se pudo guardar el perfil.',
    ca: "No s'ha pogut desar el perfil.",
    ext: 'No se pueu guardal el perfil.',
  },
  profile_saving: { es: 'Guardando...', ca: 'Desant...', ext: 'Guardandu...' },
  profile_save_changes: { es: 'Guardar cambios', ca: 'Desar canvis', ext: 'Guardal cambius' },
  profile_confirm_go: {
    es: 'Confirmar y salir a pista',
    ca: 'Confirmar i sortir a pista',
    ext: 'Confirmal y salil a pista',
  },

  /* --- COUNTDOWN GANTRY --- */
  countdown_closed_short: { es: 'CERRADA', ca: 'TANCADA', ext: 'CERRÁ' },
  countdown_auto_lock: { es: 'Cierre automático', ca: 'Tancament automàtic', ext: 'Cierri automáticu' },
  countdown_bets_closed: { es: 'PORRAS CERRADAS', ca: 'PORRES TANCADES', ext: 'PORRAS CERRÁS' },
  countdown_closes_in: { es: 'CIERRE EN', ca: 'TANCAMENT EN', ext: 'CIERRI EN' },

  /* --- PREDICTION BUILDER --- */
  not_member_title: {
    es: 'No estás inscrito en "{name}"',
    ca: 'No estàs inscrit a "{name}"',
    ext: 'No estás inscritu en "{name}"',
  },
  select_or_create_league: {
    es: 'Selecciona o crea una liga',
    ca: 'Selecciona o crea una lliga',
    ext: 'Seleciona o crea una liga',
  },
  join_or_create_hint: {
    es: 'Para enviar pronósticos primero únete o crea una liga.',
    ca: 'Per enviar pronòstics primer uneix-te o crea una lliga.',
    ext: 'Pa envial pronósticus primeru úneti o crea una liga.',
  },
  go_to_leagues: { es: 'Ir a ligas', ca: 'Anar a lligues', ext: 'Il a ligas' },
  lock_at_official_start: {
    es: '{session} · Cierre al inicio oficial',
    ca: "{session} · Tancament a l'inici oficial",
    ext: '{session} · Cierri al empiçu oficial',
  },
  your_prediction_top5: {
    es: 'Tu pronóstico · {top5}',
    ca: 'El teu pronòstic · {top5}',
    ext: 'Tu pronósticu · {top5}',
  },
  clear_btn: { es: 'Limpiar', ca: 'Netejar', ext: 'Limpial' },
  select_driver_grid_hint: {
    es: 'Selecciona un piloto en la parrilla →',
    ca: 'Selecciona un pilot a la graella →',
    ext: 'Seleciona un pilotu en la parrilla →',
  },
  empty_slot: { es: 'Vacío ({pos})', ca: 'Buit ({pos})', ext: 'Vacíu ({pos})' },
  fast_lap_pts: { es: 'Vuelta rápida (+1 pt)', ca: 'Volta ràpida (+1 pt)', ext: 'Güelta rápida (+1 pt)' },
  mazepin_pts: { es: '🐢 Premio Mazepin (+3 pts)', ca: '🐢 Premi Mazepin (+3 pts)', ext: '🐢 Premiu Mazepin (+3 pts)' },
  not_chosen: { es: 'Sin elegir', ca: 'Sense triar', ext: 'Sin elegil' },
  max_similarity: { es: 'Similitud máx.', ca: 'Similitud màx.', ext: 'Similitu más.' },
  max_abbr: { es: 'máx.', ca: 'màx.', ext: 'más.' },
  similarity_exceeded_hint: {
    es: 'Supera el límite del 75 %. Cambia al menos una elección.',
    ca: 'Supera el límit del 75 %. Canvia almenys una elecció.',
    ext: 'Supera el límiti del 75 %. Cambia al menus una eleción.',
  },
  session_closed_saved: {
    es: 'Sesión cerrada · Tu porra quedó registrada',
    ca: 'Sessió tancada · La teva porra va quedar registrada',
    ext: 'Sesión cerrá · Tu porra queó registrá',
  },
  grid_year: { es: 'Parrilla {year}', ca: 'Graella {year}', ext: 'Parrilla {year}' },
  session_closed_short: { es: 'Sesión cerrada', ca: 'Sessió tancada', ext: 'Sesión cerrá' },
  picking_vr: { es: 'Eligiendo vuelta rápida', ca: 'Triant volta ràpida', ext: 'Eligiendu güelta rápida' },
  picking_maz: { es: 'Eligiendo premio Mazepin', ca: 'Triant premi Mazepin', ext: 'Eligiendu premiu Mazepin' },
  assigning_pos: { es: 'Asignando P{pos}', ca: 'Assignant P{pos}', ext: 'Asignandu P{pos}' },
  err_session_locked_submit: {
    es: 'Semáforo apagado: esta sesión ya comenzó y las porras están cerradas.',
    ca: 'Semàfor apagat: aquesta sessió ja ha començat i les porres estan tancades.',
    ext: 'Semáforu apagau: esta sesión ya empeçó y las porras están cerrás.',
  },
  err_complete_top5: {
    es: 'Completa los 5 pilotos del Top-5 antes de enviar.',
    ca: 'Completa els 5 pilots del Top-5 abans d’enviar.',
    ext: 'Completa los 5 pilotus del Top-5 antis d’envial.',
  },
  err_duplicate_top5: {
    es: 'Error: No puedes repetir pilotos en el Top-5.',
    ca: 'Error: No pots repetir pilots al Top-5.',
    ext: 'Error: No pueis repetil pilotus en el Top-5.',
  },
  other_pilot: { es: 'otro piloto', ca: 'un altre pilot', ext: 'otru pilotu' },

  /* --- STANDINGS & BREAKDOWN --- */
  world_title: { es: 'Mundial', ca: 'Mundial', ext: 'Mundial' },
  analysis_title: { es: 'Análisis GP', ca: 'Anàlisi GP', ext: 'Análisis GP' },
  analysis_capture_prefix: { es: 'ANÁLISIS', ca: 'ANÀLISI', ext: 'ANÁLISIS' },
  select_gp: { es: 'Seleccionar gran premio', ca: 'Seleccionar gran premi', ext: 'Selecional gran premiu' },
  scope_me: { es: 'Solo yo', ca: 'Només jo', ext: 'Solu yo' },
  scope_all: { es: 'Todos', ca: 'Tothom', ext: 'Tos' },
  col_rank: { es: '#', ca: '#', ext: '#' },
  col_pilot: { es: 'PILOTO', ca: 'PILOT', ext: 'PILOTU' },
  col_gap: { es: 'GAP', ca: 'DIF', ext: 'DIF' },
  col_pts: { es: 'PTS', ca: 'PTS', ext: 'PTS' },
  leader_abbr: { es: 'LDR', ca: 'LÍD', ext: 'LÍD' },
  tb_plenos: { es: 'Plenos', ca: 'Plens', ext: 'Plenus' },
  tb_wins_race: { es: 'Vic. car.', ca: 'Vic. cur.', ext: 'Vic. car.' },
  tb_wins_qs: { es: 'Vic. Q/S', ca: 'Vic. Q/S', ext: 'Vic. Q/S' },
  status_pending: { es: 'Pendiente', ca: 'Pendent', ext: 'Pendienti' },
  status_submitted: { es: 'Enviada', ca: 'Enviada', ext: 'Enviá' },
  hit_exact_legend: { es: 'exacto', ca: 'exacte', ext: 'esatu' },
  hit_partial_legend: { es: 'semi', ca: 'parcial', ext: 'semi' },
  real_abbr: { es: 'Real:', ca: 'Real:', ext: 'Real:' },
  pick_abbr: { es: 'Apu:', ca: 'Apo:', ext: 'Apu:' },
  no_data: { es: 'Sin datos para este GP.', ca: 'Sense dades per a aquest GP.', ext: 'Sin datus pa esti GP.' },
  result_label: { es: 'RESULTADO', ca: 'RESULTAT', ext: 'RESULTAU' },
  porra_label: { es: 'PORRA', ca: 'PORRA', ext: 'PORRA' },
  waiting_results: {
    es: 'Esperando resultados oficiales...',
    ca: 'Esperant resultats oficials...',
    ext: 'Esperandu resultaus oficialis...',
  },
  pts_suffix: { es: 'pts', ca: 'pts', ext: 'pts' },

  /* --- GLOBAL STANDINGS --- */
  global_title: {
    es: 'Clasificación global · {year}',
    ca: 'Classificació global · {year}',
    ext: 'Clasificación global · {year}',
  },
  global_subtitle: {
    es: 'Ranking unificado con todas las ligas de la plataforma. Si un piloto compite en varias ligas, cuenta siempre su mejor resultado.',
    ca: 'Rànquing unificat amb totes les lligues de la plataforma. Si un pilot competeix en diverses lligues, sempre compta el seu millor resultat.',
    ext: 'Ranking unificau con toas las ligas de la plataforma. Si un pilotu compiti en varias ligas, cuenta siempri el su mejol resultau.',
  },
  global_capture_title: {
    es: 'CLASIFICACIÓN GLOBAL · {year}',
    ca: 'CLASSIFICACIÓ GLOBAL · {year}',
    ext: 'CLASIFICACIÓN GLOBAL · {year}',
  },
  global_summary_pilots: { es: '{count} pilotos únicos', ca: '{count} pilots únics', ext: '{count} pilotus únicus' },
  global_summary_leagues: { es: '{count} ligas puntuadas', ca: '{count} lligues puntuades', ext: '{count} ligas puntuás' },
  global_col_best_league: { es: 'MEJOR LIGA', ca: 'MILLOR LLIGA', ext: 'MEJOL LIGA' },
  global_leagues_badge: { es: '{count} ligas', ca: '{count} lligues', ext: '{count} ligas' },
  global_empty: {
    es: 'Todavía no hay resultados oficiales puntuados en ninguna liga para {year}.',
    ca: 'Encara no hi ha resultats oficials puntuats en cap lliga per al {year}.',
    ext: 'Toavía no hay resultaus oficialis puntuaus en ninguna liga pa {year}.',
  },
  global_best_mark_note: {
    es: 'Mejor marca obtenida en',
    ca: 'Millor marca obtinguda a',
    ext: 'Mejol marca conseguía en',
  },

  /* --- EVOLUTION / H2H / AWARDS / HEATMAP / HISTORY / RULES --- */
  evolution_title: { es: 'Evolución del campeonato', ca: 'Evolució del campionat', ext: 'Evolución del campeonatu' },
  evo_points: { es: 'Puntos', ca: 'Punts', ext: 'Puntus' },
  evo_position: { es: 'Posición', ca: 'Posició', ext: 'Posición' },
  evo_gap: { es: 'Gap líder', ca: 'Dif. líder', ext: 'Dif. lídel' },

  h2h_need_two: {
    es: 'Se necesitan al menos 2 pilotos en la liga para el comparador cara a cara.',
    ca: 'Es necessiten almenys 2 pilots a la lliga per al comparador cara a cara.',
    ext: 'Se necesitan al menus 2 pilotus en la liga pal comparaol cara a cara.',
  },
  h2h_choose_distinct: {
    es: 'Elige dos pilotos distintos.',
    ca: 'Tria dos pilots diferents.',
    ext: 'Eligi dos pilotus distintus.',
  },
  h2h_overlap: {
    es: 'Índice de coincidencia 🐑',
    ca: 'Índex de coincidència 🐑',
    ext: 'Índici de coincidencia 🐑',
  },
  h2h_total_pts: { es: 'Puntos totales', ca: 'Punts totals', ext: 'Puntus totalis' },
  h2h_gp_duels: { es: 'Duelos de GP', ca: 'Duels de GP', ext: 'Duelus de GP' },
  h2h_session_duels: { es: 'Duelos de sesión', ca: 'Duels de sessió', ext: 'Duelus de sesión' },
  h2h_exact_hits: { es: 'Posiciones exactas', ca: 'Posicions exactes', ext: 'Posicionis esatas' },
  h2h_p1_hits: { es: 'Aciertos P1', ca: 'Encerts P1', ext: 'Aciertus P1' },
  h2h_maz_hits: { es: 'Mazepin acertados', ca: 'Mazepin encertats', ext: 'Mazepin acertaus' },
  h2h_vr_hits: { es: 'Vueltas rápidas', ca: 'Voltes ràpides', ext: 'Güeltas rápidas' },
  h2h_pts_by_session: {
    es: 'Puntos por tipo de sesión',
    ca: 'Punts per tipus de sessió',
    ext: 'Puntus por tipu de sesión',
  },

  awards_title: { es: 'Premios divertidos', ca: 'Premis divertits', ext: 'Premius divertíus' },
  awards_capture_prefix: { es: 'PREMIOS', ca: 'PREMIS', ext: 'PREMIUS' },
  heatmap_title: { es: 'Mapa de predicciones', ca: 'Mapa de prediccions', ext: 'Mapa de predicionis' },
  all_sessions: { es: 'Todas las sesiones', ca: 'Totes les sessions', ext: 'Toas las sesionis' },
  award_oracle: { es: 'Oráculo', ca: 'Oracle', ext: 'Oráculu' },
  award_oracle_desc: { es: 'Mejor puntuación en un solo GP', ca: 'Millor puntuació en un sol GP', ext: 'Mejol puntuación en un solu GP' },
  award_sniper: { es: 'Francotirador', ca: 'Franctirador', ext: 'Francotiraol' },
  award_sniper_desc: { es: 'Más posiciones exactas acertadas', ca: 'Més posicions exactes encertades', ext: 'Más posicionis esatas acertás' },
  award_star_session: { es: 'Sesión estelar', ca: 'Sessió estel·lar', ext: 'Sesión estelal' },
  award_star_session_desc: { es: 'Mejor puntuación en una sola sesión', ca: 'Millor puntuació en una sola sessió', ext: 'Mejol puntuación en una sola sesión' },
  award_forgettable: { es: 'GP para olvidar', ca: 'GP per oblidar', ext: 'GP pa olbial' },
  award_forgettable_desc: { es: 'Peor puntuación en un GP', ca: 'Pitjor puntuació en un GP', ext: 'Peol puntuación en un GP' },
  award_mazepin_king: { es: 'Rey Mazepin', ca: 'Rei Mazepin', ext: 'Rei Mazepin' },
  award_mazepin_king_desc: { es: 'Más premios Mazepin acertados', ca: 'Més premis Mazepin encertats', ext: 'Más premius Mazepin acertaus' },
  award_peoples_driver: { es: 'Piloto del pueblo', ca: 'Pilot del poble', ext: 'Pilotu del pueblu' },
  award_peoples_driver_desc: { es: 'El piloto más apostado por todos', ca: 'El pilot més apostat per tothom', ext: 'El pilotu más apostau por tos' },
  award_picks: { es: 'apuestas', ca: 'apostes', ext: 'apuestas' },
  award_crystal_ball: { es: 'Bola de cristal', ca: 'Bola de cristall', ext: 'Bola de cristal' },
  award_crystal_ball_desc: { es: 'Más veces acertando el P1', ca: 'Més vegades encertant el P1', ext: 'Más vecis acertandu el P1' },
  award_bigmouth: { es: 'Bocachancla', ca: 'Bocamoll', ext: 'Bocachancla' },
  award_bigmouth_desc: { es: 'Más sesiones con 0 puntos', ca: 'Més sessions amb 0 punts', ext: 'Más sesionis con 0 puntus' },
  award_consistent: { es: 'Mr. Consistente', ca: 'Mr. Consistent', ext: 'Mr. Consistenti' },
  award_consistent_desc: { es: 'Menor variación de puntos entre GPs', ca: 'Menor variació de punts entre GPs', ext: 'Menol variación de puntus entri GPs' },
  award_copycat: { es: 'Borreguismo', ca: 'Borreguisme', ext: 'Borreguismu' },
  award_copycat_desc: { es: 'La pareja que más coincide en sus predicciones', ca: 'La parella que més coincideix en les prediccions', ext: 'La pareja que más coincii en las sus predicionis' },
  award_gp_king: { es: 'Rey del GP', ca: 'Rei del GP', ext: 'Rei del GP' },
  award_gp_king_desc: { es: 'Más victorias de GP', ca: 'Més victòries de GP', ext: 'Más vitorias de GP' },
  award_gp_wins: { es: 'victorias', ca: 'victòries', ext: 'vitorias' },
  award_hot_streak: { es: 'Racha imparable', ca: 'Ratxa imparable', ext: 'Racha imparabli' },
  award_hot_streak_desc: { es: 'Mayor racha de victorias consecutivas de sesión', ca: 'Major ratxa de victòries consecutives de sessió', ext: 'Mayol racha de vitorias consecutivas de sesión' },
  award_sessions_suffix: { es: 'sesiones', ca: 'sessions', ext: 'sesionis' },
  no_awards_data: {
    es: 'No hay datos suficientes para los premios.',
    ca: 'No hi ha dades suficients per als premis.',
    ext: 'No hay datus suficientis pa los premius.',
  },

  history_title: { es: 'Historial de predicciones', ca: 'Historial de prediccions', ext: 'Estorial de predicionis' },
  no_history_data: {
    es: 'Selecciona un GP y una sesión para ver las predicciones.',
    ca: 'Selecciona un GP i una sessió per veure les prediccions.',
    ext: 'Seleciona un GP y una sesión pa vel las predicionis.',
  },
  your_saved_hidden_bet: {
    es: 'Tu pronóstico guardado (visible solo para ti hasta el cierre)',
    ca: 'El teu pronòstic desat (visible només per a tu fins al tancament)',
    ext: 'Tu pronósticu guardau (visibli namás pa ti hasta el cierri)',
  },

  /* --- RULES VIEW --- */
  scoring_title: { es: 'Puntuación', ca: 'Puntuació', ext: 'Puntuación' },
  scoring_intro: {
    es: 'A continuación, se resume la obtención de puntos para cada una de las sesiones del fin de semana. Recuerda que para acertar la posición exacta, el piloto de tu porra debe coincidir exactamente con la posición final real. El semiacierto se da cuando tu piloto puntúa en el top-5, pero en un puesto distinto al que predijiste.',
    ca: "A continuació, es resumeix l'obtenció de punts per a cadascuna de les sessions del cap de setmana. Recorda que per encertar la posició exacta, el pilot de la teva porra ha de coincidir exactament amb la posició final real. L'encert parcial es dona quan el teu pilot puntua al top-5, però en una posició diferent a la que vas predir.",
    ext: "Aquí s'esplica cómu se dan los puntus en cá una de las sesionis del fin de semana. Alcuérdati de que pa acertal la posición esata, el pilotu de tu porra ebi coinciil esatamenti con la posición final real. El semiaciertu se da cuandu tu pilotu puntúa en el top-5, peru en un puestu distintu al que predijisti.",
  },
  rule_race: {
    es: '6 puntos por posición exacta · 2 puntos por semiacierto · +3 puntos premio Mazepin · +1 punto vuelta rápida',
    ca: '6 punts per posició exacta · 2 punts per encert parcial · +3 punts premi Mazepin · +1 punt volta ràpida',
    ext: '6 puntus por posición esata · 2 puntus por semiaciertu · +3 puntus premiu Mazepin · +1 puntu güelta rápida',
  },
  rule_quali: {
    es: '3 puntos por posición exacta · 1 punto por semiacierto',
    ca: '3 punts per posició exacta · 1 punt per encert parcial',
    ext: '3 puntus por posición esata · 1 puntu por semiaciertu',
  },
  rule_sprint: {
    es: '3 puntos por posición exacta · 1 punto por semiacierto',
    ca: '3 punts per posició exacta · 1 punt per encert parcial',
    ext: '3 puntus por posición esata · 1 puntu por semiaciertu',
  },
  rule_sprint_quali: {
    es: '1 punto por posición exacta (no hay puntos por semiacierto)',
    ca: '1 punt per posició exacta (no hi ha punts per encert parcial)',
    ext: '1 puntu por posición esata (no hay puntus por semiaciertu)',
  },
  read_full_rules: {
    es: 'Leer el reglamento oficial completo',
    ca: 'Llegir el reglament oficial complet',
    ext: 'Leel el reglamentu oficial completu',
  },
  rules_tiebreakers_title: {
    es: 'Criterios de desempate',
    ca: 'Criteris de desempat',
    ext: 'Criterius de desempati',
  },
  rules_tb_1: {
    es: 'Más plenos en carrera (5 posiciones exactas)',
    ca: 'Més plens en cursa (5 posicions exactes)',
    ext: 'Más plenus en carrera (5 posicionis esatas)',
  },
  rules_tb_2: {
    es: 'Más victorias de sesión en carrera',
    ca: 'Més victòries de sessió en cursa',
    ext: 'Más vitorias de sesión en carrera',
  },
  rules_tb_3: {
    es: 'Más victorias en clasificación',
    ca: 'Més victòries en classificació',
    ext: 'Más vitorias en clasificación',
  },
  rules_tb_4: {
    es: 'Más victorias en esprint',
    ca: 'Més victòries en esprint',
    ext: 'Más vitorias en esprint',
  },
  rules_tb_5: {
    es: 'Más victorias en clasificación del esprint',
    ca: "Més victòries en classificació de l'esprint",
    ext: 'Más vitorias en clasificación del esprint',
  },
  rules_tb_6: {
    es: 'Más aciertos en premio Mazepin',
    ca: 'Més encerts en premi Mazepin',
    ext: 'Más aciertus en premiu Mazepin',
  },
  rules_tb_7: {
    es: 'Más aciertos en vuelta rápida (si persiste → ex-aequo)',
    ca: 'Més encerts en volta ràpida (si persisteix → ex-aequo)',
    ext: 'Más aciertus en güelta rápida (si sigui igual → ex-aequo)',
  },
  rules_lock_visibility_title: {
    es: 'Cierre y visibilidad',
    ca: 'Tancament i visibilitat',
    ext: 'Cierri y visibiliá',
  },
  rules_auto_lock_label: { es: 'Cierre automático:', ca: 'Tancament automàtic:', ext: 'Cierri automáticu:' },
  rules_auto_lock_desc: {
    es: 'las porras se bloquean en el servidor en el minuto exacto de inicio oficial de cada sesión.',
    ca: "les porres es bloquegen al servidor en el minut exacte d'inici oficial de cada sessió.",
    ext: 'las porras se bloquean en el servidol en el minutu esatu del empiçu oficial de cá sesión.',
  },
  rules_anticopy_label: { es: 'Anti-copia 75 %:', ca: 'Anticòpia 75 %:', ext: 'Anti-copia 75 %:' },
  rules_anticopy_desc: {
    es: 'máximo 5/7 coincidencias en carrera y 3/5 en el resto de sesiones cuando la liga lo activa (solo ligas privadas de hasta 10 pilotos).',
    ca: 'màxim 5/7 coincidències en cursa i 3/5 a la resta de sessions quan la lliga ho activa (només lligues privades de fins a 10 pilots).',
    ext: 'másimu 5/7 coincidencias en carrera y 3/5 en el restu de sesionis cuandu la liga lo ativa (namás ligas privás de hasta 10 pilotus).',
  },
  rules_parc_ferme_label: { es: 'Parque cerrado:', ca: 'Parc tancat:', ext: 'Parqui cerrau:' },
  rules_parc_ferme_desc: {
    es: 'si el administrador de la liga lo activa, los pronósticos rivales solo se revelan al empezar la sesión.',
    ca: "si l'administrador de la lliga ho activa, els pronòstics rivals només es revelen en començar la sessió.",
    ext: 'si el administraol de la liga lo ativa, los pronósticus rivalis namás se ven al empeçal la sesión.',
  },

  /* --- PALMARÉS --- */
  palmares_select_league: {
    es: 'Selecciona una liga para ver su palmarés histórico.',
    ca: 'Selecciona una lliga per veure el seu palmarès històric.',
    ext: 'Seleciona una liga pa vel el su palmarés estóricu.',
  },
  palmares_loading: {
    es: 'Cargando historial completo de temporadas...',
    ca: "Carregant l'historial complet de temporades...",
    ext: 'Cargandu el estorial completu de temporás...',
  },
  palmares_next_open_title: {
    es: 'Temporada {year} abierta · {count} grandes premios disponibles',
    ca: 'Temporada {year} oberta · {count} grans premis disponibles',
    ext: 'Temporá {year} abierta · {count} grandis premius disponiblis',
  },
  palmares_next_open_desc: {
    es: 'Calendario oficial de OpenF1 cargado. Ya puedes enviar tus pronósticos anticipados.',
    ca: "Calendari oficial d'OpenF1 carregat. Ja pots enviar els teus pronòstics anticipats.",
    ext: "Calendariu oficial d'OpenF1 cargau. Ya pueis envial tus pronósticus anticipaus.",
  },
  palmares_go_year: { es: 'Ir a {year}', ca: 'Anar al {year}', ext: 'Il a {year}' },
  palmares_alltime_title: {
    es: 'Clasificación histórica acumulada · {league}',
    ca: 'Classificació històrica acumulada · {league}',
    ext: 'Clasificación estórica acumulá · {league}',
  },
  palmares_empty: {
    es: 'Aún no hay temporadas puntuadas en esta liga.',
    ca: 'Encara no hi ha temporades puntuades en aquesta lliga.',
    ext: 'Toavía no hay temporás puntuás en esta liga.',
  },
  palmares_col_titles: { es: 'Títulos', ca: 'Títols', ext: 'Títulus' },
  palmares_col_total_pts: { es: 'Pts totales', ca: 'Pts totals', ext: 'Pts totalis' },
  palmares_col_best_year: { es: 'Mejor año', ca: 'Millor any', ext: 'Mejol añu' },
  palmares_col_race_wins: { es: 'Vic. carrera', ca: 'Vic. cursa', ext: 'Vic. carrera' },
  palmares_col_mazepins: { es: 'Mazepins', ca: 'Mazepins', ext: 'Mazepins' },
  palmares_by_season: {
    es: 'Palmarés por temporada ({count})',
    ca: 'Palmarès per temporada ({count})',
    ext: 'Palmarés por temporá ({count})',
  },
  palmares_explore_year: { es: 'Explorar {year}', ca: 'Explorar {year}', ext: 'Esploral {year}' },

  /* --- LEAGUES PANEL --- */
  leagues_subtitle: {
    es: 'Compite en ligas privadas por invitación o únete a campeonatos públicos abiertos.',
    ca: 'Competeix en lligues privades per invitació o uneix-te a campionats públics oberts.',
    ext: 'Compiti en ligas privás por invitación o úneti a campeonatus públicus abiertus.',
  },
  league_code_placeholder: {
    es: 'Código (ej. SUR-26F)',
    ca: 'Codi (ex. SUR-26F)',
    ext: 'Códigu (ej. SUR-26F)',
  },
  join_btn: { es: 'Unirme', ca: "Unir-m'hi", ext: 'Unilmi' },
  new_league_btn: { es: 'Nueva liga', ca: 'Nova lliga', ext: 'Nueva liga' },
  create_league_title: { es: 'Crear nueva liga', ca: 'Crear nova lliga', ext: 'Creal nueva liga' },
  league_name_label: { es: 'Nombre de la liga', ca: 'Nom de la lliga', ext: 'Nombri de la liga' },
  league_name_placeholder: {
    es: 'Ej. Porra paddock {year}',
    ca: 'Ex. Porra pàdoc {year}',
    ext: 'Ej. Porra paddock {year}',
  },
  league_desc_label: { es: 'Descripción', ca: 'Descripció', ext: 'Descrición' },
  optional_label: { es: '(opcional)', ca: '(opcional)', ext: '(ocional)' },
  league_desc_placeholder: {
    es: 'Ej. Liga de colegas · el último paga las cañas',
    ca: "Ex. Lliga d'amics · l'últim paga les canyes",
    ext: 'Ej. Liga de colegas · el últimu paga las cañas',
  },
  league_access_type: { es: 'Tipo de acceso', ca: "Tipus d'accés", ext: 'Tipu d’acesu' },
  league_access_private_desc: {
    es: 'Solo con código de invitación y plazas limitadas.',
    ca: "Només amb codi d'invitació i places limitades.",
    ext: 'Namás con códigu d’invitación y plaças limitás.',
  },
  league_access_public_desc: {
    es: 'Visible en el directorio público y abierta a todo el mundo sin límite.',
    ca: 'Visible al directori públic i oberta a tothom sense límit.',
    ext: 'Visibli en el diretoriu públicu y abierta a tol mundu sin límiti.',
  },
  visibility_private: { es: 'Privada', ca: 'Privada', ext: 'Privá' },
  visibility_public: { es: 'Pública', ca: 'Pública', ext: 'Pública' },
  seats_count: { es: '{count} plazas', ca: '{count} places', ext: '{count} plaças' },
  seats_infinite: { es: '∞ plazas', ca: '∞ places', ext: '∞ plaças' },
  decrease_seats: { es: 'Reducir plazas', ca: 'Reduir places', ext: 'Reducil plaças' },
  increase_seats: { es: 'Aumentar plazas', ca: 'Augmentar places', ext: 'Aumental plaças' },
  league_presession_title: {
    es: 'Visibilidad antes del inicio de sesión',
    ca: "Visibilitat abans de l'inici de sessió",
    ext: 'Visibiliá antis del empiçu de sesión',
  },
  league_presession_pf_desc: {
    es: 'Parque cerrado: las porras rivales quedan ocultas hasta la hora oficial de inicio.',
    ca: "Parc tancat: les porres rivals queden ocultes fins a l'hora oficial d'inici.",
    ext: 'Parqui cerrau: las porras rivalis quean ocultas hasta la hora oficial d’empiçu.',
  },
  league_presession_open_desc: {
    es: 'Porras abiertas: los pronósticos enviados se muestran al instante en el historial.',
    ca: "Porres obertes: els pronòstics enviats es mostren a l'instant a l'historial.",
    ext: 'Porras abiertas: los pronósticus enviaus se muestran al istanti en el estorial.',
  },
  league_anticopy_title: { es: 'Regla anti-copia del 75 %', ca: 'Regla anticòpia del 75 %', ext: 'Regla anti-copia del 75 %' },
  league_anticopy_desc: {
    es: 'Impide enviar una porra con un 75 % o más de coincidencias con otro jugador de la liga.',
    ca: 'Impedeix enviar una porra amb un 75 % o més de coincidències amb un altre jugador de la lliga.',
    ext: 'Impíi envial una porra con un 75 % o más de coincidencias con otru jugaol de la liga.',
  },
  league_anticopy_limit_desc: {
    es: 'No disponible en ligas de más de 10 jugadores o públicas.',
    ca: 'No disponible en lligues de més de 10 jugadors o públiques.',
    ext: 'No disponibli en ligas de más de 10 jugaolis o públicas.',
  },
  league_spectators_title: {
    es: 'Permitir espectadores invitados',
    ca: 'Permetre espectadors convidats',
    ext: 'Permitil espetaolis invitaus',
  },
  league_spectators_desc: {
    es: 'Cualquiera con el enlace podrá consultar la clasificación en solo lectura.',
    ca: 'Qualsevol amb l’enllaç podrà consultar la classificació en mode només lectura.',
    ext: 'Cualquiera con el enlaci podrá consultal la clasificación en solu letura.',
  },
  creating_btn: { es: 'Creando...', ca: 'Creant...', ext: 'Creandu...' },
  create_league_btn: { es: 'Crear liga', ca: 'Crear lliga', ext: 'Creal liga' },
  league_name_min_err: {
    es: 'El nombre de la liga debe tener al menos 2 caracteres.',
    ca: 'El nom de la lliga ha de tenir almenys 2 caràcters.',
    ext: 'El nombri de la liga ebi tenel al menus 2 carateris.',
  },
  league_created_ok: {
    es: 'Liga creada correctamente.',
    ca: 'Lliga creada correctament.',
    ext: 'Liga creá corretamenti.',
  },
  league_joined_ok: {
    es: 'Te has unido a la liga.',
    ca: "T'has unit a la lliga.",
    ext: 'T’has uníu a la liga.',
  },
  league_joined_named_ok: {
    es: 'Te has unido a "{name}".',
    ca: 'T’has unit a "{name}".',
    ext: 'T’has uníu a "{name}".',
  },
  league_deleted_ok: {
    es: 'Liga "{name}" eliminada permanentemente.',
    ca: 'Lliga "{name}" eliminada permanentment.',
    ext: 'Liga "{name}" esborrá pa siempri.',
  },
  league_invite_share_text: {
    es: 'Únete a mi porra de F1 "{name}"\nCódigo: {code}\n{url}',
    ca: 'Uneix-te a la meva porra de F1 "{name}"\nCodi: {code}\n{url}',
    ext: 'Úneti a la mi porra de F1 "{name}"\nCódigu: {code}\n{url}',
  },
  my_leagues_title: { es: 'Mis ligas', ca: 'Les meves lligues', ext: 'Las mis ligas' },
  visible_leagues_title: { es: 'Ligas visibles', ca: 'Lligues visibles', ext: 'Ligas visiblis' },
  no_leagues_yet: {
    es: 'Todavía no formas parte de ninguna liga. Crea una nueva o únete a una liga pública abajo.',
    ca: 'Encara no formes part de cap lliga. Crea’n una de nova o uneix-te a una lliga pública a sota.',
    ext: 'Toavía no formas parti de ninguna liga. Crea una nueva o úneti a una liga pública abaju.',
  },
  active_badge: { es: '● Activa', ca: '● Activa', ext: '● Ativa' },
  admin_badge: { es: 'Admin', ca: 'Admin', ext: 'Admin' },
  pilots_count_suffix: { es: 'pilotos', ca: 'pilots', ext: 'pilotus' },
  anticopy_short: { es: 'Anti-copia 75 %', ca: 'Anticòpia 75 %', ext: 'Anti-copia 75 %' },
  copied_btn: { es: 'Copiado', ca: 'Copiat', ext: 'Copiau' },
  invite_btn: { es: 'Invitar', ca: 'Convidar', ext: 'Invital' },
  league_admin_section: {
    es: 'Ajustes de administración · {name}',
    ca: "Configuració d'administració · {name}",
    ext: 'Ajustis d’aministración · {name}',
  },
  league_presession_short: { es: 'Visibilidad pre-sesión', ca: 'Visibilitat presessió', ext: 'Visibiliá pre-sesión' },
  league_presession_switch_desc: {
    es: 'Cambia entre parque cerrado y porras abiertas en cualquier momento.',
    ca: 'Canvia entre parc tancat i porres obertes en qualsevol moment.',
    ext: 'Cambia entri parqui cerrau y porras abiertas en cualquier momentu.',
  },
  league_anticopy_short_desc: {
    es: 'Bloquea pronósticos demasiado parecidos a los ya enviados.',
    ca: 'Bloqueja pronòstics massa semblants als ja enviats.',
    ext: 'Bloquea pronósticus mu parecíus a los ya enviaus.',
  },
  league_max_seats: { es: 'Plazas máximas', ca: 'Places màximes', ext: 'Plaças másimas' },
  league_seats_occupied: {
    es: 'Actualmente {count} de {max} ocupadas.',
    ca: 'Actualment {count} de {max} ocupades.',
    ext: 'Atualmenti {count} de {max} ocupás.',
  },
  league_invite_code: { es: 'Código de invitación', ca: "Codi d'invitació", ext: 'Códigu d’invitación' },
  regenerate_btn: { es: 'Regenerar', ca: 'Regenerar', ext: 'Regeneral' },
  league_members_title: {
    es: 'Pilotos inscritos ({count})',
    ca: 'Pilots inscrits ({count})',
    ext: 'Pilotus inscritus ({count})',
  },
  legacy_pending_login: {
    es: '(histórico · pendiente de login)',
    ca: '(històric · pendent de sessió)',
    ext: '(estóricu · pendienti de login)',
  },
  link_manually: {
    es: 'Vincular manualmente...',
    ca: 'Vincular manualment...',
    ext: 'Vinculal manualmenti...',
  },
  kick_member_title: { es: 'Expulsar de la liga', ca: 'Expulsar de la lliga', ext: 'Espulsal de la liga' },
  creator_badge: { es: 'Creador', ca: 'Creador', ext: 'Creaol' },
  delete_league_btn: { es: 'Eliminar liga', ca: 'Eliminar lliga', ext: 'Esborral liga' },
  public_leagues_title: {
    es: 'Ligas públicas ({count})',
    ca: 'Lligues públiques ({count})',
    ext: 'Ligas públicas ({count})',
  },
  no_public_leagues: {
    es: 'Aún no hay ligas públicas abiertas.',
    ca: 'Encara no hi ha lligues públiques obertes.',
    ext: 'Toavía no hay ligas públicas abiertas.',
  },
  view_btn: { es: 'Ver', ca: 'Veure', ext: 'Vel' },
  joined_badge: { es: 'Inscrito', ca: 'Inscrit', ext: 'Inscritu' },

  /* --- HARDENED DELETE LEAGUE MODAL --- */
  delete_modal_kicker: {
    es: 'ZONA DE PELIGRO · ACCIÓN IRREVERSIBLE',
    ca: 'ZONA DE PERILL · ACCIÓ IRREVERSIBLE',
    ext: 'ZONA DE PELIGRU · ACIÓN IRREVERSIBLI',
  },
  delete_modal_title: {
    es: 'Eliminar liga permanentemente',
    ca: 'Eliminar lliga permanentment',
    ext: 'Esborral liga pa siempri',
  },
  delete_modal_warning: {
    es: 'Vas a borrar "{name}" ({count} pilotos · código {code}). Se eliminarán de forma definitiva todas sus porras históricas, ajustes y puntuación global. Esta operación NO se puede deshacer.',
    ca: 'Estàs a punt d’esborrar "{name}" ({count} pilots · codi {code}). S’eliminaran definitivament totes les seves porres històriques, configuració i puntuació global. Aquesta operació NO es pot desfer.',
    ext: 'Vas a esborral "{name}" ({count} pilotus · códigu {code}). Se quitarán pa siempri toas las sus porras estóricas, ajustis y puntuación global. Esta operación NO se puei deshacil.',
  },
  delete_modal_check_label: {
    es: 'Entiendo que se borrarán para siempre la liga y todo su historial de porras.',
    ca: 'Entenc que s’esborraran per sempre la lliga i tot el seu historial de porres.',
    ext: 'Entiendu que se van a esborral pa siempri la liga y tol su estorial de porras.',
  },
  delete_modal_type_label: {
    es: 'Para confirmar, escribe exactamente el nombre de la liga:',
    ca: 'Per confirmar, escriu exactament el nom de la lliga:',
    ext: 'Pa confirmal, escribi esatamenti el nombri de la liga:',
  },
  delete_modal_match_ok: {
    es: 'Nombre confirmado',
    ca: 'Nom confirmat',
    ext: 'Nombri confirmau',
  },
  delete_modal_wait_btn: {
    es: 'Espera {seconds}s para confirmar',
    ca: 'Espera {seconds}s per confirmar',
    ext: 'Espera {seconds}s pa confirmal',
  },
  delete_modal_confirm_btn: {
    es: 'Eliminar liga definitivamente',
    ca: 'Eliminar lliga definitivament',
    ext: 'Esborral liga pa siempri',
  },
  delete_modal_deleting: {
    es: 'Eliminando...',
    ca: 'Eliminant...',
    ext: 'Esborrandu...',
  },

  /* --- ADMIN RACE CONTROL --- */
  admin_active_season: { es: 'Temporada activa', ca: 'Temporada activa', ext: 'Temporá ativa' },
  admin_active_season_desc: {
    es: 'Cambia de temporada para consultar archivos históricos o arrancar el nuevo año.',
    ca: "Canvia de temporada per consultar arxius històrics o començar l'any nou.",
    ext: 'Cambia de temporá pa consultal archivus estóricus o arrancal el añu nuevu.',
  },
  admin_sync_title: { es: 'Sincronizar con OpenF1', ca: 'Sincronitzar amb OpenF1', ext: 'Sincronizal con OpenF1' },
  admin_sync_desc: {
    es: 'Actualiza calendario, horarios de cierre, fotos de pilotos y resultados finalizados.',
    ca: 'Actualitza calendari, horaris de tancament, fotos de pilots i resultats finalitzats.',
    ext: 'Atualiza calendariu, horarius de cierri, fotus de pilotus y resultaus finalizaus.',
  },
  admin_syncing: { es: 'Sincronizando...', ca: 'Sincronitzant...', ext: 'Sincronizandu...' },
  admin_sync_btn: { es: 'Sincronizar {year}', ca: 'Sincronitzar {year}', ext: 'Sincronizal {year}' },
  admin_sync_connecting: { es: 'Conectando con OpenF1...', ca: 'Connectant amb OpenF1...', ext: 'Conetandu con OpenF1...' },
  admin_sync_ok: {
    es: 'Temporada {year} sincronizada: {gps} GPs, {drivers} pilotos, {results} resultados.',
    ca: 'Temporada {year} sincronitzada: {gps} GPs, {drivers} pilots, {results} resultats.',
    ext: 'Temporá {year} sincronizá: {gps} GPs, {drivers} pilotus, {results} resultaus.',
  },
  admin_translations_title: { es: 'Traducciones privadas', ca: 'Traduccions privades', ext: 'Traducionis privás' },
  admin_translations_desc: {
    es: 'Sube tu translations.json a Firestore sin exponerlo en el repositorio.',
    ca: 'Puja el teu translations.json a Firestore sense exposar-lo al repositori.',
    ext: 'Subi tu translations.json a Firestore sin esponelu en el repositoriu.',
  },
  admin_upload_json: { es: 'Subir JSON', ca: 'Pujar JSON', ext: 'Subil JSON' },
  admin_translations_ok: {
    es: 'Traducciones privadas guardadas en Firestore (sin exponerlas en GitHub).',
    ca: 'Traduccions privades desades a Firestore (sense exposar-les a GitHub).',
    ext: 'Traducionis privás guardás en Firestore (sin esponelas en GitHub).',
  },
  admin_invalid_json: { es: 'JSON inválido: {msg}', ca: 'JSON no vàlid: {msg}', ext: 'JSON no válidu: {msg}' },
  admin_import_csv_title: {
    es: 'Importar CSV de Google Sheets',
    ca: 'Importar CSV de Google Sheets',
    ext: 'Importal CSV de Google Sheets',
  },
  admin_import_csv_desc: {
    es: 'Vuelca el histórico de {year} en la liga activa ({league}).',
    ca: "Aboca l'històric del {year} a la lliga activa ({league}).",
    ext: 'Vuelca el estóricu de {year} en la liga ativa ({league}).',
  },
  admin_none_league: { es: 'ninguna', ca: 'cap', ext: 'ninguna' },
  admin_choose_csv: { es: 'Elegir CSV', ca: 'Triar CSV', ext: 'Elegil CSV' },
  admin_import_ok: {
    es: 'Importados {rows} pronósticos ({sessions} sesiones) en "{league}".',
    ca: 'Importats {rows} pronòstics ({sessions} sessions) a "{league}".',
    ext: 'Importaus {rows} pronósticus ({sessions} sesionis) en "{league}".',
  },
  admin_backup_title: { es: 'Copia de seguridad', ca: 'Còpia de seguretat', ext: 'Copia de seguriá' },
  admin_backup_desc: {
    es: 'Exporta liga, resultados y pronósticos completos en JSON.',
    ca: 'Exporta lliga, resultats i pronòstics complets en JSON.',
    ext: 'Esporta liga, resultaus y pronósticus completus en JSON.',
  },
  admin_download_json: { es: 'Descargar JSON', ca: 'Descarregar JSON', ext: 'Descargal JSON' },
  admin_overrides_title: {
    es: 'Overrides manuales (Mazepin, vuelta rápida y sanciones FIA)',
    ca: 'Correccions manuals (Mazepin, volta ràpida i sancions FIA)',
    ext: 'Ajustis manualis (Mazepin, güelta rápida y sancionis FIA)',
  },
  admin_top5_label: {
    es: 'Top-5 oficial (5 códigos separados por coma)',
    ca: 'Top-5 oficial (5 codis separats per coma)',
    ext: 'Top-5 oficial (5 códigus separaus por coma)',
  },
  admin_note_label: { es: 'Nota', ca: 'Nota', ext: 'Nota' },
  admin_note_placeholder: {
    es: 'Ej. Abandono vuelta 1 / Sanción +5s',
    ca: 'Ex. Abandonament volta 1 / Sanció +5s',
    ext: 'Ej. Abandonu güelta 1 / Sanción +5s',
  },
  admin_save_override: { es: 'Guardar override', ca: 'Desar correcció', ext: 'Guardal ajusti' },
  admin_override_saved: {
    es: 'Override guardado para {gp} ({session}).',
    ca: 'Correcció desada per a {gp} ({session}).',
    ext: 'Ajusti guardau pa {gp} ({session}).',
  },

  /* --- ERROR BOUNDARY --- */
  error_red_flag: {
    es: '🚩 Bandera roja · Error de interfaz',
    ca: '🚩 Bandera vermella · Error d’interfície',
    ext: '🚩 Bandera roja · Error d’interfaz',
  },
  error_render_title: {
    es: 'Algo falló al renderizar la pantalla',
    ca: 'Alguna cosa ha fallat en carregar la pantalla',
    ext: 'Algu falló al cargal la pantalla',
  },
  error_reload_btn: { es: 'Recargar', ca: 'Recarregar', ext: 'Recargal' },
  error_clear_cache_btn: { es: 'Limpiar caché', ca: 'Netejar memòria cau', ext: 'Limpial caché' },

  /* --- SHARED MISC --- */
  err_duplicate: { es: 'Error: Pilotos duplicados', ca: 'Error: Pilots duplicats', ext: 'Error: Pilotus duplicaus' },
  err_similarity_prefix: {
    es: 'PORRA BLOQUEADA: Tu porra tiene ',
    ca: 'PORRA BLOQUEJADA: La teva porra té ',
    ext: 'PORRA BLOQUEÁ: Tu porra tieni ',
  },
  err_similarity_mid: {
    es: ' coincidencias con la de ',
    ca: ' coincidències amb la de ',
    ext: ' coincidencias con la de ',
  },
  err_similarity_max: {
    es: ' (máximo permitido: ',
    ca: ' (màxim permès: ',
    ext: ' (másimu permitíu: ',
  },
  err_similarity_suffix: {
    es: '). El reglamento prohíbe un 75 % o más de similitud.',
    ca: '). El reglament prohibeix un 75 % o més de similitud.',
    ext: '). El reglamentu proíbi un 75 % o más de similitu.',
  },
  notify_updated: { es: 'Porra actualizada', ca: 'Porra actualitzada', ext: 'Porra atualizá' },
  notify_submitted: { es: 'Porra enviada', ca: 'Porra enviada', ext: 'Porra enviá' },
  current_gp: { es: 'GP actual', ca: 'GP actual', ext: 'GP atual' },
  guest_notice: {
    es: 'Estás como espectador. Inicia sesión con Google y únete a una liga para enviar pronósticos.',
    ca: 'Estàs com a espectador. Inicia sessió amb Google i uneix-te a una lliga per enviar pronòstics.',
    ext: 'Estás comu espetaol. Inicia sesión con Google y úneti a una liga pa envial pronósticus.',
  },
  screenshot_btn: { es: 'Compartir', ca: 'Compartir', ext: 'Compartil' },
  parc_ferme_badge: { es: 'Parque cerrado', ca: 'Parc tancat', ext: 'Parqui cerrau' },
  open_bets_badge: { es: 'Porras abiertas', ca: 'Porres obertes', ext: 'Porras abiertas' },
  session_locked: {
    es: 'Sesión cerrada (semáforo apagado)',
    ca: 'Sessió tancada (semàfor apagat)',
    ext: 'Sesión cerrá (semáforu apagau)',
  },
  parc_ferme_hidden: {
    es: 'PARQUE CERRADO ACTIVO · Las predicciones de los rivales se revelarán automáticamente al inicio de la sesión.',
    ca: "PARC TANCAT ACTIU · Les prediccions dels rivals es revelaran automàticament a l'inici de la sessió.",
    ext: 'PARQUI CERRAU ATIVU · Las predicionis de los rivalis se revelarán automáticamenti al empiçu de la sesión.',
  },
};

export type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

export function mergeTranslations(
  base: TranslationsBundle,
  override?: Partial<TranslationsBundle> | null
): TranslationsBundle {
  if (!override) return base;
  const merged: TranslationsBundle = {
    ...base,
    _config: {
      default: override._config?.default ?? base._config.default,
      languages: {
        ...base._config.languages,
        ...(override._config?.languages ?? {}),
      },
    },
  };
  for (const [key, val] of Object.entries(override)) {
    if (key === '_config' || !val || typeof val !== 'object') continue;
    const prev = merged[key];
    merged[key] = {
      ...(prev && typeof prev === 'object' ? (prev as Record<string, string>) : {}),
      ...(val as Record<string, string>),
    };
  }
  return merged;
}

export function translateKey(
  bundle: TranslationsBundle,
  key: string,
  lang: string,
  vars?: Record<string, string | number>
): string {
  const defaultLang = bundle._config?.default ?? 'es';
  const entry = bundle[key];
  let out = key;
  if (entry && typeof entry === 'object' && !('languages' in entry)) {
    const map = entry as Record<string, string>;
    out = map[lang] || map[defaultLang] || map.es || key;
  }
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function translateSession(
  bundle: TranslationsBundle,
  sesion: SessionType,
  lang: string
): string {
  switch (sesion) {
    case 'Carrera':
      return translateKey(bundle, 'session_race', lang);
    case 'Clasificación':
      return translateKey(bundle, 'session_quali', lang);
    case 'Esprint':
      return translateKey(bundle, 'session_sprint', lang);
    case 'Clasificación del esprint':
      return translateKey(bundle, 'session_sprint_quali', lang);
    default:
      return sesion;
  }
}

export function getLocaleForLang(lang: string): string {
  if (lang === 'ca') return 'ca-ES';
  return 'es-ES';
}
