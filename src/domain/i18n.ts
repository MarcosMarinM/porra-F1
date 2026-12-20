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
      en: {
        label: 'English',
        flag: '/flag-en.svg',
      },
    },
  },

  /* --- APP SHELL & AUTH --- */
  app_title: {
    es: 'LA CARRERA MÁS SURREALIST',
    ca: 'LA CURSA MÉS SURREALIST',
    ext: 'LA CARRERA MÁS SURREALIST',
    en: 'LA CARRERA MÁS SURREALIST',
  },
  app_tagline: {
    es: 'Porra de Fórmula 1 con ligas públicas y privadas, estadísticas y clasificación global.',
    ca: 'Porra de Fórmula 1 amb lligues públiques i privades, estadístiques i classificació global.',
    ext: 'Porra de Fórmula 1 con ligas públicas y privás, estadísticas y clasificación global.',
    en: 'Formula 1 predictions with public and private leagues, analytics, and global standings.',
  },
  panel_title: {
    es: 'Panel de control',
    ca: 'Panell de control',
    ext: 'Panel de control',
    en: 'Control panel',
  },
  code_label: { es: 'Código', ca: 'Codi', ext: 'Códigu', en: 'Code' },
  data_source: {
    es: 'Datos oficiales de OpenF1.',
    ca: "Dades oficials d'OpenF1.",
    ext: "Datus oficialis d'OpenF1.",
    en: 'Official OpenF1 data.',
  },
  season_label: { es: 'Temporada', ca: 'Temporada', ext: 'Temporá', en: 'Season' },
  season_upper: {
    es: 'TEMPORADA {year}',
    ca: 'TEMPORADA {year}',
    ext: 'TEMPORÁ {year}',
    en: 'SEASON {year}',
  },
  season_year: {
    es: 'Temporada {year}',
    ca: 'Temporada {year}',
    ext: 'Temporá {year}',
    en: '{year} season',
  },
  connecting_paddock: {
    es: 'Conectando con el paddock...',
    ca: 'Connectant amb el pàdoc...',
    ext: 'Conetandu con el paddock...',
    en: 'Connecting to the paddock...',
  },
  loading_telemetry: {
    es: 'Cargando telemetría F1...',
    ca: 'Carregant telemetria F1...',
    ext: 'Cargandu telemetría F1...',
    en: 'Loading F1 telemetry...',
  },
  demo_mode_notice: {
    es: 'Modo demo local activo (sin .env de Firebase).',
    ca: 'Mode demo local actiu (sense .env de Firebase).',
    ext: 'Modu demo local ativu (sin .env de Firebase).',
    en: 'Local demo mode active (no Firebase .env configured).',
  },
  demo_ribbon_title: {
    es: 'Modo demo local',
    ca: 'Mode demo local',
    ext: 'Modu demo local',
    en: 'Local demo mode',
  },
  demo_ribbon_text: {
    es: 'Todo funciona en tu navegador. Añade tu .env de Firebase Spark para activar producción.',
    ca: 'Tot funciona al teu navegador. Afegeix el teu .env de Firebase Spark per activar producció.',
    ext: 'To funciona en tu navegaol. Añadi tu .env de Firebase Spark pa atival produción.',
    en: 'Everything runs in your browser. Add your Firebase Spark .env to enable production.',
  },
  demo_simulate_signup: {
    es: 'Simular registro nuevo (código 3 letras)',
    ca: 'Simular registre nou (codi de 3 lletres)',
    ext: 'Simulal registru nuevu (códigu de 3 letras)',
    en: 'Simulate new sign-up (3-letter code)',
  },
  invite_detected: {
    es: 'Invitación detectada: {code}. Inicia sesión con Google para unirte.',
    ca: 'Invitació detectada: {code}. Inicia sessió amb Google per unir-t’hi.',
    ext: 'Invitación detetá: {code}. Inicia sesión con Google pa uniti.',
    en: 'Invite detected: {code}. Sign in with Google to join.',
  },
  invite_not_found: {
    es: 'Código de invitación «{code}» no encontrado.',
    ca: 'Codi d’invitació «{code}» no trobat.',
    ext: 'Códigu d’invitación «{code}» no topau.',
    en: 'Invite code “{code}” not found.',
  },
  joined_league_banner: {
    es: '🏁 ¡Te has unido a «{name}»!',
    ca: '🏁 T’has unit a «{name}»!',
    ext: '🏁 ¡T’has uníu a «{name}»!',
    en: '🏁 You joined “{name}”!',
  },
  google_login_error: {
    es: 'Error al iniciar sesión con Google.',
    ca: 'Error en iniciar sessió amb Google.',
    ext: 'Error al inicial sesión con Google.',
    en: 'Failed to sign in with Google.',
  },
  edit_pilot_code_title: {
    es: 'Editar código de piloto',
    ca: 'Editar codi de pilot',
    ext: 'Edital códigu de pilotu',
    en: 'Edit driver code',
  },
  close_btn: { es: 'Cerrar', ca: 'Tancar', ext: 'Cerral', en: 'Close' },
  cancel_btn: { es: 'Cancelar', ca: 'Cancel·lar', ext: 'Cancelal', en: 'Cancel' },
  login_google: {
    es: 'Iniciar sesión',
    ca: 'Inicia sessió',
    ext: 'Inicial sesión',
    en: 'Sign in',
  },
  sign_in_btn: {
    es: 'Iniciar sesión',
    ca: 'Inicia sessió',
    ext: 'Inicial sesión',
    en: 'Sign in',
  },
  enter_guest: {
    es: 'Entrar al paddock como invitado',
    ca: 'Entrar al pàdoc com a convidat',
    ext: 'Entral al paddock comu invitau',
    en: 'Enter the paddock as a guest',
  },
  logout: { es: 'Entrar al box', ca: 'Entrar a boxs', ext: 'Entral al box', en: 'Box, box (sign out)' },
  err_signin_league_first: {
    es: 'Inicia sesión y elige una liga.',
    ca: 'Inicia sessió i tria una lliga.',
    ext: 'Inicia sesión y eligi una liga.',
    en: 'Sign in and choose a league first.',
  },
  err_select_league_first: {
    es: 'Selecciona una liga primero.',
    ca: 'Selecciona una lliga primer.',
    ext: 'Seleciona una liga primeru.',
    en: 'Select a league first.',
  },
  err_no_league_with_code: {
    es: 'No existe ninguna liga con el código «{code}».',
    ca: 'No existeix cap lliga amb el codi «{code}».',
    ext: 'No esisti ninguna liga con el códigu «{code}».',
    en: 'No league found with code “{code}”.',
  },
  err_league_not_found: {
    es: 'Liga no encontrada.',
    ca: 'Lliga no trobada.',
    ext: 'Liga no topá.',
    en: 'League not found.',
  },
  err_league_full: {
    es: 'Esta liga está completa ({count}/{max} pilotos).',
    ca: 'Aquesta lliga està completa ({count}/{max} pilots).',
    ext: 'Esta liga está completa ({count}/{max} pilotus).',
    en: 'This league is full ({count}/{max} drivers).',
  },
  err_csv_empty: {
    es: 'El archivo CSV está vacío.',
    ca: "L'arxiu CSV està buit.",
    ext: 'El archivu CSV está vacíu.',
    en: 'The CSV file is empty.',
  },

  /* --- NAVIGATION TABS --- */
  tab_submit: { es: 'Enviar pronóstico', ca: 'Enviar pronòstic', ext: 'Envial pronósticu', en: 'Submit picks' },
  tab_standings: { es: 'Clasificación', ca: 'Classificació', ext: 'Clasificación', en: 'Standings' },
  tab_global: { es: 'Global', ca: 'Global', ext: 'Global', en: 'Global' },
  tab_evolution: { es: 'Evolución', ca: 'Evolució', ext: 'Evolución', en: 'Evolution' },
  tab_h2h: { es: 'Cara a cara', ca: 'Cara a cara', ext: 'Cara a cara', en: 'Head to head' },
  tab_awards: { es: 'Premios', ca: 'Premis', ext: 'Premius', en: 'Awards' },
  tab_heatmap: { es: 'Heatmap', ca: 'Mapa de calor', ext: 'Mapa de calol', en: 'Heatmap' },
  tab_history: { es: 'Historial', ca: 'Historial', ext: 'Estorial', en: 'History' },
  tab_rules: { es: 'Reglamento', ca: 'Reglament', ext: 'Reglamentu', en: 'Rules' },
  tab_leagues: { es: 'Ligas', ca: 'Lligues', ext: 'Ligas', en: 'Leagues' },
  tab_palmares: { es: 'Palmarés', ca: 'Palmarès', ext: 'Palmarés', en: 'Hall of fame' },
  tab_admin: { es: 'Dirección FIA', ca: 'Direcció FIA', ext: 'Direción FIA', en: 'Race control' },

  /* --- SESSIONS & POSITIONS --- */
  new_porra: { es: 'Nueva porra', ca: 'Nova porra', ext: 'Nueva porra', en: 'New prediction' },
  gp_label: { es: 'Gran premio', ca: 'Gran premi', ext: 'Gran premiu', en: 'Grand Prix' },
  session_label: { es: 'Sesión', ca: 'Sessió', ext: 'Sesión', en: 'Session' },
  session_sprint_quali: {
    es: 'Clasificación del esprint',
    ca: "Classificació de l'esprint",
    ext: 'Clasificación del esprint',
    en: 'Sprint qualifying',
  },
  session_sprint: { es: 'Esprint', ca: 'Esprint', ext: 'Esprint', en: 'Sprint' },
  session_quali: { es: 'Clasificación', ca: 'Classificació', ext: 'Clasificación', en: 'Qualifying' },
  session_race: { es: 'Carrera', ca: 'Cursa', ext: 'Carrera', en: 'Race' },
  top5_label: { es: 'Top-5', ca: 'Top-5', ext: 'Top-5', en: 'Top 5' },
  pos_1: { es: '1º', ca: '1r', ext: '1u', en: '1st' },
  pos_2: { es: '2º', ca: '2n', ext: '2u', en: '2nd' },
  pos_3: { es: '3º', ca: '3r', ext: '3u', en: '3rd' },
  pos_4: { es: '4º', ca: '4t', ext: '4u', en: '4th' },
  pos_5: { es: '5º', ca: '5è', ext: '5u', en: '5th' },
  extras_label: { es: 'Extras de carrera', ca: 'Extres de cursa', ext: 'Estras de carrera', en: 'Race extras' },
  fast_lap: { es: 'Vuelta rápida', ca: 'Volta ràpida', ext: 'Güelta rápida', en: 'Fastest lap' },
  mazepin_prize: { es: 'Premio Mazepin', ca: 'Premi Mazepin', ext: 'Premiu Mazepin', en: 'Mazepin award' },
  submit_btn: { es: 'ENVIAR PORRA', ca: 'ENVIAR PORRA', ext: 'ENVIAL PORRA', en: 'SUBMIT PICKS' },
  update_btn: { es: 'ACTUALIZAR PORRA', ca: 'ACTUALITZAR PORRA', ext: 'ATUALIZAL PORRA', en: 'UPDATE PICKS' },
  submit_btn_multi: {
    es: 'ENVIAR PORRA ({count} LIGAS)',
    ca: 'ENVIAR PORRA ({count} LLIGUES)',
    ext: 'ENVIAL PORRA ({count} LIGAS)',
    en: 'SUBMIT PICKS ({count} LEAGUES)',
  },
  submitting_btn: { es: 'Enviando...', ca: 'Enviant...', ext: 'Enviandu...', en: 'Submitting...' },
  multi_league_target_label: {
    es: 'Enviar a ligas ({selected}/{total})',
    ca: 'Enviar a lligues ({selected}/{total})',
    ext: 'Envial a ligas ({selected}/{total})',
    en: 'Submit to leagues ({selected}/{total})',
  },
  multi_league_all_btn: { es: 'Todas', ca: 'Totes', ext: 'Toas', en: 'All' },
  multi_league_only_active_btn: { es: 'Solo activa', ca: 'Només activa', ext: 'Namás ativa', en: 'Active only' },
  notify_multi_all_ok: {
    es: 'Porra enviada a {count} ligas.',
    ca: 'Porra enviada a {count} lligues.',
    ext: 'Porra enviá a {count} ligas.',
    en: 'Picks submitted to {count} leagues.',
  },
  notify_multi_partial: {
    es: 'Enviada a {ok}/{total} ligas. Incidencias: {errors}',
    ca: 'Enviada a {ok}/{total} lligues. Incidències: {errors}',
    ext: 'Enviá a {ok}/{total} ligas. Incidencias: {errors}',
    en: 'Submitted to {ok}/{total} leagues. Issues: {errors}',
  },

  /* --- ONBOARDING / PROFILE MODAL --- */
  profile_edit_title: {
    es: 'Editar perfil de piloto',
    ca: 'Editar perfil de pilot',
    ext: 'Edital perfil de pilotu',
    en: 'Edit driver profile',
  },
  profile_setup_title: {
    es: 'Configura tu código de piloto',
    ca: 'Configura el teu codi de pilot',
    ext: 'Configura tu códigu de pilotu',
    en: 'Set up your driver code',
  },
  profile_code_label: {
    es: 'Código de piloto (3 letras mayúsculas)',
    ca: 'Codi de pilot (3 lletres majúscules)',
    ext: 'Códigu de pilotu (3 letras mayúsculas)',
    en: 'Driver code (3 uppercase letters)',
  },
  profile_preview: { es: 'Vista previa:', ca: 'Vista prèvia:', ext: 'Vista previa:', en: 'Preview:' },
  profile_code_help: {
    es: 'Tu acceso sigue siendo Google; este código te identifica en todas las ligas y es único para cada piloto.',
    ca: "El teu accés continua sent Google; aquest codi t'identifica a totes les lligues i és únic per a cada pilot.",
    ext: "Tu acesu sigui siendu Google; esti códigu t'identifica en toas las ligas y es únicu pa cá pilotu.",
    en: 'You still sign in with Google; this code identifies you across all leagues and is unique to each driver.',
  },
  profile_name_label: { es: 'Nombre visible', ca: 'Nom visible', ext: 'Nombri visibli', en: 'Display name' },
  profile_color_label: { es: 'Color', ca: 'Color', ext: 'Colol', en: 'Colour' },
  profile_code_invalid: {
    es: 'Introduce exactamente 3 letras mayúsculas (A-Z, Ñ).',
    ca: 'Introdueix exactament 3 lletres majúscules (A-Z, Ñ).',
    ext: 'Meti esatamenti 3 letras mayúsculas (A-Z, Ñ).',
    en: 'Enter exactly 3 uppercase letters (A–Z, Ñ).',
  },
  err_pilot_code_taken: {
    es: 'El código {code} ya está en uso por otro piloto. Elige otro.',
    ca: 'El codi {code} ja el fa servir un altre pilot. Tria’n un altre.',
    ext: 'El códigu {code} ya lo gasta otru pilotu. Eligi otru.',
    en: 'The code {code} is already taken by another driver. Please pick another.',
  },
  profile_code_available: {
    es: 'Código disponible',
    ca: 'Codi disponible',
    ext: 'Códigu disponibli',
    en: 'Code available',
  },
  profile_save_error: {
    es: 'No se pudo guardar el perfil.',
    ca: "No s'ha pogut desar el perfil.",
    ext: 'No se pueu guardal el perfil.',
    en: 'Could not save profile.',
  },
  profile_saving: { es: 'Guardando...', ca: 'Desant...', ext: 'Guardandu...', en: 'Saving...' },
  profile_save_changes: { es: 'Guardar cambios', ca: 'Desar canvis', ext: 'Guardal cambius', en: 'Save changes' },
  profile_confirm_go: {
    es: 'Confirmar y salir a pista',
    ca: 'Confirmar i sortir a pista',
    ext: 'Confirmal y salil a pista',
    en: 'Confirm and hit the track',
  },

  /* --- COUNTDOWN GANTRY --- */
  countdown_closed_short: { es: 'CERRADA', ca: 'TANCADA', ext: 'CERRÁ', en: 'CLOSED' },
  countdown_auto_lock: { es: 'Cierre automático', ca: 'Tancament automàtic', ext: 'Cierri automáticu', en: 'Auto-lock' },
  countdown_bets_closed: { es: 'PORRAS CERRADAS', ca: 'PORRES TANCADES', ext: 'PORRAS CERRÁS', en: 'PICKS LOCKED' },
  countdown_closes_in: { es: 'CIERRE EN', ca: 'TANCAMENT EN', ext: 'CIERRI EN', en: 'LOCKS IN' },

  /* --- PREDICTION BUILDER --- */
  not_member_title: {
    es: 'No estás inscrito en «{name}»',
    ca: 'No estàs inscrit a «{name}»',
    ext: 'No estás inscritu en «{name}»',
    en: 'You are not a member of “{name}”',
  },
  select_or_create_league: {
    es: 'Selecciona o crea una liga',
    ca: 'Selecciona o crea una lliga',
    ext: 'Seleciona o crea una liga',
    en: 'Select or create a league',
  },
  join_or_create_hint: {
    es: 'Para enviar pronósticos primero únete o crea una liga.',
    ca: 'Per enviar pronòstics primer uneix-te o crea una lliga.',
    ext: 'Pa envial pronósticus primeru úneti o crea una liga.',
    en: 'Join or create a league first to submit predictions.',
  },
  go_to_leagues: { es: 'Ir a ligas', ca: 'Anar a lligues', ext: 'Il a ligas', en: 'Go to leagues' },
  lock_at_official_start: {
    es: '{session} · Cierre al inicio oficial',
    ca: "{session} · Tancament a l'inici oficial",
    ext: '{session} · Cierri al empiçu oficial',
    en: '{session} · Locks at official start',
  },
  your_prediction_top5: {
    es: 'Tu pronóstico · {top5}',
    ca: 'El teu pronòstic · {top5}',
    ext: 'Tu pronósticu · {top5}',
    en: 'Your picks · {top5}',
  },
  clear_btn: { es: 'Limpiar', ca: 'Netejar', ext: 'Limpial', en: 'Clear' },
  select_driver_grid_hint: {
    es: 'Selecciona un piloto en la parrilla →',
    ca: 'Selecciona un pilot a la graella →',
    ext: 'Seleciona un pilotu en la parrilla →',
    en: 'Pick a driver from the grid →',
  },
  empty_slot: { es: 'Vacío ({pos})', ca: 'Buit ({pos})', ext: 'Vacíu ({pos})', en: 'Empty ({pos})' },
  fast_lap_pts: { es: 'Vuelta rápida (+1 pt)', ca: 'Volta ràpida (+1 pt)', ext: 'Güelta rápida (+1 pt)', en: 'Fastest lap (+1 pt)' },
  mazepin_pts: { es: '🐢 Premio Mazepin (+3 pts)', ca: '🐢 Premi Mazepin (+3 pts)', ext: '🐢 Premiu Mazepin (+3 pts)', en: '🐢 Mazepin award (+3 pts)' },
  not_chosen: { es: 'Sin elegir', ca: 'Sense triar', ext: 'Sin elegil', en: 'Not selected' },
  max_similarity: { es: 'Similitud máx.', ca: 'Similitud màx.', ext: 'Similitu más.', en: 'Max similarity' },
  max_abbr: { es: 'máx.', ca: 'màx.', ext: 'más.', en: 'max' },
  similarity_exceeded_hint: {
    es: 'Supera el límite del 75 %. Cambia al menos una elección.',
    ca: 'Supera el límit del 75 %. Canvia almenys una elecció.',
    ext: 'Supera el límiti del 75 %. Cambia al menus una eleción.',
    en: 'Exceeds the 75% limit. Change at least one selection.',
  },
  session_closed_saved: {
    es: 'Sesión cerrada · Tu porra quedó registrada',
    ca: 'Sessió tancada · La teva porra va quedar registrada',
    ext: 'Sesión cerrá · Tu porra queó registrá',
    en: 'Session locked · Your picks are saved',
  },
  grid_year: { es: 'Parrilla {year}', ca: 'Graella {year}', ext: 'Parrilla {year}', en: '{year} grid' },
  session_closed_short: { es: 'Sesión cerrada', ca: 'Sessió tancada', ext: 'Sesión cerrá', en: 'Session locked' },
  picking_vr: { es: 'Eligiendo vuelta rápida', ca: 'Triant volta ràpida', ext: 'Eligiendu güelta rápida', en: 'Picking fastest lap' },
  picking_maz: { es: 'Eligiendo premio Mazepin', ca: 'Triant premi Mazepin', ext: 'Eligiendu premiu Mazepin', en: 'Picking Mazepin award' },
  assigning_pos: { es: 'Asignando P{pos}', ca: 'Assignant P{pos}', ext: 'Asignandu P{pos}', en: 'Assigning P{pos}' },
  err_session_locked_submit: {
    es: 'Semáforo apagado: esta sesión ya comenzó y las porras están cerradas.',
    ca: 'Semàfor apagat: aquesta sessió ja ha començat i les porres estan tancades.',
    ext: 'Semáforu apagau: esta sesión ya empeçó y las porras están cerrás.',
    en: 'Lights out: this session has already started and picks are locked.',
  },
  err_complete_top5: {
    es: 'Completa los 5 pilotos del Top-5 antes de enviar.',
    ca: 'Completa els 5 pilots del Top-5 abans d’enviar.',
    ext: 'Completa los 5 pilotus del Top-5 antis d’envial.',
    en: 'Fill in all 5 drivers in the Top 5 before submitting.',
  },
  err_duplicate_top5: {
    es: 'Error: No puedes repetir pilotos en el Top-5.',
    ca: 'Error: No pots repetir pilots al Top-5.',
    ext: 'Error: No pueis repetil pilotus en el Top-5.',
    en: 'Error: you cannot pick the same driver twice in the Top 5.',
  },
  other_pilot: { es: 'otro piloto', ca: 'un altre pilot', ext: 'otru pilotu', en: 'another player' },

  /* --- STANDINGS & BREAKDOWN --- */
  world_title: { es: 'Mundial', ca: 'Mundial', ext: 'Mundial', en: 'Championship' },
  analysis_title: { es: 'Análisis GP', ca: 'Anàlisi GP', ext: 'Análisis GP', en: 'GP breakdown' },
  gp_total_label: { es: 'Total GP', ca: 'Total GP', ext: 'Total GP', en: 'GP total' },
  analysis_capture_prefix: { es: 'ANÁLISIS', ca: 'ANÀLISI', ext: 'ANÁLISIS', en: 'BREAKDOWN' },
  select_gp: { es: 'Seleccionar gran premio', ca: 'Seleccionar gran premi', ext: 'Selecional gran premiu', en: 'Select Grand Prix' },
  scope_me: { es: 'Solo yo', ca: 'Només jo', ext: 'Solu yo', en: 'Just me' },
  scope_all: { es: 'Todos', ca: 'Tothom', ext: 'Tos', en: 'Everyone' },
  col_rank: { es: '#', ca: '#', ext: '#', en: '#' },
  col_pilot: { es: 'PILOTO', ca: 'PILOT', ext: 'PILOTU', en: 'DRIVER' },
  col_gap: { es: 'GAP', ca: 'DIF', ext: 'DIF', en: 'GAP' },
  col_pts: { es: 'PTS', ca: 'PTS', ext: 'PTS', en: 'PTS' },
  leader_abbr: { es: 'LDR', ca: 'LÍD', ext: 'LÍD', en: 'LDR' },
  tb_plenos: { es: 'Plenos', ca: 'Plens', ext: 'Plenus', en: 'Full houses' },
  tb_wins_race: { es: 'Vic. car.', ca: 'Vic. cur.', ext: 'Vic. car.', en: 'Race wins' },
  tb_wins_qs: { es: 'Vic. Q/S', ca: 'Vic. Q/S', ext: 'Vic. Q/S', en: 'Q/S wins' },
  status_pending: { es: 'Pendiente', ca: 'Pendent', ext: 'Pendienti', en: 'Pending' },
  status_submitted: { es: 'Enviada', ca: 'Enviada', ext: 'Enviá', en: 'Submitted' },
  hit_exact_legend: { es: 'exacto', ca: 'exacte', ext: 'esatu', en: 'exact' },
  hit_partial_legend: { es: 'semi', ca: 'parcial', ext: 'semi', en: 'partial' },
  real_abbr: { es: 'Real:', ca: 'Real:', ext: 'Real:', en: 'Actual:' },
  pick_abbr: { es: 'Apu:', ca: 'Apo:', ext: 'Apu:', en: 'Pick:' },
  no_data: { es: 'Sin datos para este GP.', ca: 'Sense dades per a aquest GP.', ext: 'Sin datus pa esti GP.', en: 'No data for this GP.' },
  result_label: { es: 'RESULTADO', ca: 'RESULTAT', ext: 'RESULTAU', en: 'RESULT' },
  porra_label: { es: 'PORRA', ca: 'PORRA', ext: 'PORRA', en: 'PICKS' },
  waiting_results: {
    es: 'Esperando resultados oficiales...',
    ca: 'Esperant resultats oficials...',
    ext: 'Esperandu resultaus oficialis...',
    en: 'Waiting for official results...',
  },
  pts_suffix: { es: 'pts', ca: 'pts', ext: 'pts', en: 'pts' },

  /* --- GLOBAL STANDINGS --- */
  global_title: {
    es: 'Clasificación global · {year}',
    ca: 'Classificació global · {year}',
    ext: 'Clasificación global · {year}',
    en: 'Global standings · {year}',
  },
  global_subtitle: {
    es: 'Ranking unificado con todas las ligas de la plataforma. Si un piloto compite en varias ligas, cuenta siempre su mejor resultado.',
    ca: 'Rànquing unificat amb totes les lligues de la plataforma. Si un pilot competeix en diverses lligues, sempre compta el seu millor resultat.',
    ext: 'Ranking unificau con toas las ligas de la plataforma. Si un pilotu compiti en varias ligas, cuenta siempri el su mejol resultau.',
    en: 'Unified leaderboard across every league on the platform. If a driver plays in multiple leagues, only their best result counts.',
  },
  global_capture_title: {
    es: 'CLASIFICACIÓN GLOBAL · {year}',
    ca: 'CLASSIFICACIÓ GLOBAL · {year}',
    ext: 'CLASIFICACIÓN GLOBAL · {year}',
    en: 'GLOBAL STANDINGS · {year}',
  },
  global_summary_pilots: {
    es: '{count} pilotos únicos',
    ca: '{count} pilots únics',
    ext: '{count} pilotus únicus',
    en: '{count} unique drivers',
  },
  global_summary_leagues: {
    es: '{count} ligas puntuadas',
    ca: '{count} lligues puntuades',
    ext: '{count} ligas puntuás',
    en: '{count} scored leagues',
  },
  global_col_best_league: { es: 'MEJOR LIGA', ca: 'MILLOR LLIGA', ext: 'MEJOL LIGA', en: 'BEST LEAGUE' },
  global_leagues_badge: { es: '{count} ligas', ca: '{count} lligues', ext: '{count} ligas', en: '{count} leagues' },
  global_empty: {
    es: 'Todavía no hay resultados oficiales puntuados en ninguna liga para {year}.',
    ca: 'Encara no hi ha resultats oficials puntuats en cap lliga per al {year}.',
    ext: 'Toavía no hay resultaus oficialis puntuaus en ninguna liga pa {year}.',
    en: 'No official scored results in any league for {year} yet.',
  },
  global_best_mark_note: {
    es: 'Mejor marca obtenida en',
    ca: 'Millor marca obtinguda a',
    ext: 'Mejol marca conseguía en',
    en: 'Best score achieved in',
  },

  /* --- EVOLUTION / H2H / AWARDS / HEATMAP / HISTORY / RULES --- */
  evolution_title: {
    es: 'Evolución del campeonato',
    ca: 'Evolució del campionat',
    ext: 'Evolución del campeonatu',
    en: 'Championship evolution',
  },
  evo_points: { es: 'Puntos', ca: 'Punts', ext: 'Puntus', en: 'Points' },
  evo_position: { es: 'Posición', ca: 'Posició', ext: 'Posición', en: 'Position' },
  evo_gap: { es: 'Gap líder', ca: 'Dif. líder', ext: 'Dif. lídel', en: 'Gap to leader' },

  h2h_need_two: {
    es: 'Se necesitan al menos 2 pilotos en la liga para el comparador cara a cara.',
    ca: 'Es necessiten almenys 2 pilots a la lliga per al comparador cara a cara.',
    ext: 'Se necesitan al menus 2 pilotus en la liga pal comparaol cara a cara.',
    en: 'At least 2 drivers in the league are needed for the head-to-head comparison.',
  },
  h2h_choose_distinct: {
    es: 'Elige dos pilotos distintos.',
    ca: 'Tria dos pilots diferents.',
    ext: 'Eligi dos pilotus distintus.',
    en: 'Choose two different drivers.',
  },
  h2h_overlap: {
    es: 'Índice de coincidencia 🐑',
    ca: 'Índex de coincidència 🐑',
    ext: 'Índici de coincidencia 🐑',
    en: 'Pick overlap 🐑',
  },
  h2h_total_pts: { es: 'Puntos totales', ca: 'Punts totals', ext: 'Puntus totalis', en: 'Total points' },
  h2h_gp_duels: { es: 'Duelos de GP', ca: 'Duels de GP', ext: 'Duelus de GP', en: 'GP duels' },
  h2h_session_duels: { es: 'Duelos de sesión', ca: 'Duels de sessió', ext: 'Duelus de sesión', en: 'Session duels' },
  h2h_exact_hits: { es: 'Posiciones exactas', ca: 'Posicions exactes', ext: 'Posicionis esatas', en: 'Exact positions' },
  h2h_p1_hits: { es: 'Aciertos P1', ca: 'Encerts P1', ext: 'Aciertus P1', en: 'P1 hits' },
  h2h_maz_hits: { es: 'Mazepin acertados', ca: 'Mazepin encertats', ext: 'Mazepin acertaus', en: 'Mazepin hits' },
  h2h_vr_hits: { es: 'Vueltas rápidas', ca: 'Voltes ràpides', ext: 'Güeltas rápidas', en: 'Fastest laps' },
  h2h_pts_by_session: {
    es: 'Puntos por tipo de sesión',
    ca: 'Punts per tipus de sessió',
    ext: 'Puntus por tipu de sesión',
    en: 'Points by session type',
  },

  awards_title: { es: 'Premios divertidos', ca: 'Premis divertits', ext: 'Premius divertíus', en: 'Fun awards' },
  awards_capture_prefix: { es: 'PREMIOS', ca: 'PREMIS', ext: 'PREMIUS', en: 'AWARDS' },
  heatmap_title: { es: 'Mapa de predicciones', ca: 'Mapa de prediccions', ext: 'Mapa de predicionis', en: 'Prediction heatmap' },
  all_sessions: { es: 'Todas las sesiones', ca: 'Totes les sessions', ext: 'Toas las sesionis', en: 'All sessions' },
  award_oracle: { es: 'Oráculo', ca: 'Oracle', ext: 'Oráculu', en: 'Oracle' },
  award_oracle_desc: {
    es: 'Mejor puntuación en un solo GP',
    ca: 'Millor puntuació en un sol GP',
    ext: 'Mejol puntuación en un solu GP',
    en: 'Best score in a single GP',
  },
  award_sniper: { es: 'Francotirador', ca: 'Franctirador', ext: 'Francotiraol', en: 'Sharpshooter' },
  award_sniper_desc: {
    es: 'Más posiciones exactas acertadas',
    ca: 'Més posicions exactes encertades',
    ext: 'Más posicionis esatas acertás',
    en: 'Most exact positions predicted',
  },
  award_star_session: { es: 'Sesión estelar', ca: 'Sessió estel·lar', ext: 'Sesión estelal', en: 'Star session' },
  award_star_session_desc: {
    es: 'Mejor puntuación en una sola sesión',
    ca: 'Millor puntuació en una sola sessió',
    ext: 'Mejol puntuación en una sola sesión',
    en: 'Highest score in a single session',
  },
  award_forgettable: { es: 'GP para olvidar', ca: 'GP per oblidar', ext: 'GP pa olbial', en: 'GP to forget' },
  award_forgettable_desc: {
    es: 'Peor puntuación en un GP',
    ca: 'Pitjor puntuació en un GP',
    ext: 'Peol puntuación en un GP',
    en: 'Lowest score in a GP',
  },
  award_mazepin_king: { es: 'Rey Mazepin', ca: 'Rei Mazepin', ext: 'Rei Mazepin', en: 'King Mazepin' },
  award_mazepin_king_desc: {
    es: 'Más premios Mazepin acertados',
    ca: 'Més premis Mazepin encertats',
    ext: 'Más premius Mazepin acertaus',
    en: 'Most Mazepin awards predicted',
  },
  award_peoples_driver: { es: 'Piloto del pueblo', ca: 'Pilot del poble', ext: 'Pilotu del pueblu', en: "People's driver" },
  award_peoples_driver_desc: {
    es: 'El piloto más apostado por todos',
    ca: 'El pilot més apostat per tothom',
    ext: 'El pilotu más apostau por tos',
    en: 'Most frequently picked F1 driver',
  },
  award_picks: { es: 'apuestas', ca: 'apostes', ext: 'apuestas', en: 'picks' },
  award_crystal_ball: { es: 'Bola de cristal', ca: 'Bola de cristall', ext: 'Bola de cristal', en: 'Crystal ball' },
  award_crystal_ball_desc: {
    es: 'Más veces acertando el P1',
    ca: 'Més vegades encertant el P1',
    ext: 'Más vecis acertandu el P1',
    en: 'Most times predicting P1',
  },
  award_bigmouth: { es: 'Bocachancla', ca: 'Bocamoll', ext: 'Bocachancla', en: 'Zero hero' },
  award_bigmouth_desc: {
    es: 'Más sesiones con 0 puntos',
    ca: 'Més sessions amb 0 punts',
    ext: 'Más sesionis con 0 puntus',
    en: 'Most sessions scoring 0 points',
  },
  award_consistent: { es: 'Mr. Consistente', ca: 'Mr. Consistent', ext: 'Mr. Consistenti', en: 'Mr. Consistent' },
  award_consistent_desc: {
    es: 'Menor variación de puntos entre GPs',
    ca: 'Menor variació de punts entre GPs',
    ext: 'Menol variación de puntus entri GPs',
    en: 'Lowest points variance across GPs',
  },
  award_copycat: { es: 'Borreguismo', ca: 'Borreguisme', ext: 'Borreguismu', en: 'Copycats' },
  award_copycat_desc: {
    es: 'La pareja que más coincide en sus predicciones',
    ca: 'La parella que més coincideix en les prediccions',
    ext: 'La pareja que más coincii en las sus predicionis',
    en: 'Pair with the most matching predictions',
  },
  award_gp_king: { es: 'Rey del GP', ca: 'Rei del GP', ext: 'Rei del GP', en: 'GP king' },
  award_gp_king_desc: { es: 'Más victorias de GP', ca: 'Més victòries de GP', ext: 'Más vitorias de GP', en: 'Most GP wins' },
  award_gp_wins: { es: 'victorias', ca: 'victòries', ext: 'vitorias', en: 'wins' },
  award_hot_streak: { es: 'Racha imparable', ca: 'Ratxa imparable', ext: 'Racha imparabli', en: 'Hot streak' },
  award_hot_streak_desc: {
    es: 'Mayor racha de victorias consecutivas de sesión',
    ca: 'Major ratxa de victòries consecutives de sessió',
    ext: 'Mayol racha de vitorias consecutivas de sesión',
    en: 'Longest run of consecutive session wins',
  },
  award_sessions_suffix: { es: 'sesiones', ca: 'sessions', ext: 'sesionis', en: 'sessions' },
  no_awards_data: {
    es: 'No hay datos suficientes para los premios.',
    ca: 'No hi ha dades suficients per als premis.',
    ext: 'No hay datus suficientis pa los premius.',
    en: 'Not enough data for awards yet.',
  },

  history_title: {
    es: 'Historial de predicciones',
    ca: 'Historial de prediccions',
    ext: 'Estorial de predicionis',
    en: 'Prediction history',
  },
  no_history_data: {
    es: 'Selecciona un GP y una sesión para ver las predicciones.',
    ca: 'Selecciona un GP i una sessió per veure les prediccions.',
    ext: 'Seleciona un GP y una sesión pa vel las predicionis.',
    en: 'Select a GP and session to view predictions.',
  },
  your_saved_hidden_bet: {
    es: 'Tu pronóstico guardado (visible solo para ti hasta el cierre)',
    ca: 'El teu pronòstic desat (visible només per a tu fins al tancament)',
    ext: 'Tu pronósticu guardau (visibli namás pa ti hasta el cierri)',
    en: 'Your saved picks (visible only to you until session lock)',
  },

  /* --- RULES VIEW --- */
  scoring_title: { es: 'Puntuación', ca: 'Puntuació', ext: 'Puntuación', en: 'Scoring' },
  scoring_intro: {
    es: 'A continuación, se resume la obtención de puntos para cada una de las sesiones del fin de semana. Recuerda que para acertar la posición exacta, el piloto de tu porra debe coincidir exactamente con la posición final real. El semiacierto se da cuando tu piloto puntúa en el top-5, pero en un puesto distinto al que predijiste.',
    ca: "A continuació, es resumeix l'obtenció de punts per a cadascuna de les sessions del cap de setmana. Recorda que per encertar la posició exacta, el pilot de la teva porra ha de coincidir exactament amb la posició final real. L'encert parcial es dona quan el teu pilot puntua al top-5, però en una posició diferent a la que vas predir.",
    ext: "Aquí s'esplica cómu se dan los puntus en cá una de las sesionis del fin de semana. Alcuérdati de que pa acertal la posición esata, el pilotu de tu porra ebi coinciil esatamenti con la posición final real. El semiaciertu se da cuandu tu pilotu puntúa en el top-5, peru en un puestu distintu al que predijisti.",
    en: 'Below is how points are awarded across each session of a race weekend. An exact hit requires your driver to finish in the exact position predicted. A partial hit is scored when your driver finishes inside the top 5, but in a different position.',
  },
  rule_race: {
    es: '6 puntos por posición exacta · 2 puntos por semiacierto · +3 puntos premio Mazepin · +1 punto vuelta rápida',
    ca: '6 punts per posició exacta · 2 punts per encert parcial · +3 punts premi Mazepin · +1 punt volta ràpida',
    ext: '6 puntus por posición esata · 2 puntus por semiaciertu · +3 puntus premiu Mazepin · +1 puntu güelta rápida',
    en: '6 pts per exact position · 2 pts per partial hit · +3 pts Mazepin award · +1 pt fastest lap',
  },
  rule_quali: {
    es: '3 puntos por posición exacta · 1 punto por semiacierto',
    ca: '3 punts per posició exacta · 1 punt per encert parcial',
    ext: '3 puntus por posición esata · 1 puntu por semiaciertu',
    en: '3 pts per exact position · 1 pt per partial hit',
  },
  rule_sprint: {
    es: '3 puntos por posición exacta · 1 punto por semiacierto',
    ca: '3 punts per posició exacta · 1 punt per encert parcial',
    ext: '3 puntus por posición esata · 1 puntu por semiaciertu',
    en: '3 pts per exact position · 1 pt per partial hit',
  },
  rule_sprint_quali: {
    es: '1 punto por posición exacta (no hay puntos por semiacierto)',
    ca: '1 punt per posició exacta (no hi ha punts per encert parcial)',
    ext: '1 puntu por posición esata (no hay puntus por semiaciertu)',
    en: '1 pt per exact position (no partial hit points)',
  },
  read_full_rules: {
    es: 'Leer el reglamento oficial completo',
    ca: 'Llegir el reglament oficial complet',
    ext: 'Leel el reglamentu oficial completu',
    en: 'Read the full official rulebook',
  },
  rules_tiebreakers_title: {
    es: 'Criterios de desempate',
    ca: 'Criteris de desempat',
    ext: 'Criterius de desempati',
    en: 'Tie-breakers',
  },
  rules_tb_1: {
    es: 'Más plenos en carrera (5 posiciones exactas)',
    ca: 'Més plens en cursa (5 posicions exactes)',
    ext: 'Más plenus en carrera (5 posicionis esatas)',
    en: 'Most full-house races (all 5 positions exact)',
  },
  rules_tb_2: {
    es: 'Más victorias de sesión en carrera',
    ca: 'Més victòries de sessió en cursa',
    ext: 'Más vitorias de sesión en carrera',
    en: 'Most race session wins',
  },
  rules_tb_3: {
    es: 'Más victorias en clasificación',
    ca: 'Més victòries en classificació',
    ext: 'Más vitorias en clasificación',
    en: 'Most qualifying wins',
  },
  rules_tb_4: {
    es: 'Más victorias en esprint',
    ca: 'Més victòries en esprint',
    ext: 'Más vitorias en esprint',
    en: 'Most sprint wins',
  },
  rules_tb_5: {
    es: 'Más victorias en clasificación del esprint',
    ca: "Més victòries en classificació de l'esprint",
    ext: 'Más vitorias en clasificación del esprint',
    en: 'Most sprint qualifying wins',
  },
  rules_tb_6: {
    es: 'Más aciertos en premio Mazepin',
    ca: 'Més encerts en premi Mazepin',
    ext: 'Más aciertus en premiu Mazepin',
    en: 'Most Mazepin award hits',
  },
  rules_tb_7: {
    es: 'Más aciertos en vuelta rápida (si persiste → ex-aequo)',
    ca: 'Més encerts en volta ràpida (si persisteix → ex-aequo)',
    ext: 'Más aciertus en güelta rápida (si sigui igual → ex-aequo)',
    en: 'Most fastest lap hits (if still level → ex-aequo)',
  },
  rules_lock_visibility_title: {
    es: 'Cierre y visibilidad',
    ca: 'Tancament i visibilitat',
    ext: 'Cierri y visibiliá',
    en: 'Locking and visibility',
  },
  rules_auto_lock_label: {
    es: 'Cierre automático:',
    ca: 'Tancament automàtic:',
    ext: 'Cierri automáticu:',
    en: 'Auto-lock:',
  },
  rules_auto_lock_desc: {
    es: 'las porras se bloquean en el servidor en el minuto exacto de inicio oficial de cada sesión.',
    ca: "les porres es bloquegen al servidor en el minut exacte d'inici oficial de cada sessió.",
    ext: 'las porras se bloquean en el servidol en el minutu esatu del empiçu oficial de cá sesión.',
    en: 'picks are locked on the server at the exact official start time of each session.',
  },
  rules_anticopy_label: {
    es: 'Anti-copia 75 %:',
    ca: 'Anticòpia 75 %:',
    ext: 'Anti-copia 75 %:',
    en: '75% anti-copying:',
  },
  rules_anticopy_desc: {
    es: 'máximo 5/7 coincidencias en carrera y 3/5 en el resto de sesiones cuando la liga lo activa (solo ligas privadas de hasta 10 pilotos).',
    ca: 'màxim 5/7 coincidències en cursa i 3/5 a la resta de sessions quan la lliga ho activa (només lligues privades de fins a 10 pilots).',
    ext: 'másimu 5/7 coincidencias en carrera y 3/5 en el restu de sesionis cuandu la liga lo ativa (namás ligas privás de hasta 10 pilotus).',
    en: 'maximum 5/7 matching picks in races and 3/5 in other sessions when enabled (private leagues up to 10 drivers only).',
  },
  rules_parc_ferme_label: {
    es: 'Parque cerrado:',
    ca: 'Parc tancat:',
    ext: 'Parqui cerrau:',
    en: 'Parc fermé:',
  },
  rules_parc_ferme_desc: {
    es: 'si el administrador de la liga lo activa, los pronósticos rivales solo se revelan al empezar la sesión.',
    ca: "si l'administrador de la lliga ho activa, els pronòstics rivals només es revelen en començar la sessió.",
    ext: 'si el administraol de la liga lo ativa, los pronósticus rivalis namás se ven al empeçal la sesión.',
    en: 'when enabled by the league admin, rival predictions are hidden until the session starts.',
  },

  /* --- PALMARÉS --- */
  palmares_select_league: {
    es: 'Selecciona una liga para ver su palmarés histórico.',
    ca: 'Selecciona una lliga per veure el seu palmarès històric.',
    ext: 'Seleciona una liga pa vel el su palmarés estóricu.',
    en: 'Select a league to view its all-time hall of fame.',
  },
  palmares_loading: {
    es: 'Cargando historial completo de temporadas...',
    ca: "Carregant l'historial complet de temporades...",
    ext: 'Cargandu el estorial completu de temporás...',
    en: 'Loading complete season history...',
  },
  palmares_next_open_title: {
    es: 'Temporada {year} abierta · {count} grandes premios disponibles',
    ca: 'Temporada {year} oberta · {count} grans premis disponibles',
    ext: 'Temporá {year} abierta · {count} grandis premius disponiblis',
    en: '{year} season open · {count} Grands Prix available',
  },
  palmares_next_open_desc: {
    es: 'Calendario oficial de OpenF1 cargado. Ya puedes enviar tus pronósticos anticipados.',
    ca: "Calendari oficial d'OpenF1 carregat. Ja pots enviar els teus pronòstics anticipats.",
    ext: "Calendariu oficial d'OpenF1 cargau. Ya pueis envial tus pronósticus anticipaus.",
    en: 'Official OpenF1 calendar loaded. You can already submit early predictions.',
  },
  palmares_go_year: { es: 'Ir a {year}', ca: 'Anar al {year}', ext: 'Il a {year}', en: 'Go to {year}' },
  palmares_alltime_title: {
    es: 'Clasificación histórica acumulada · {league}',
    ca: 'Classificació històrica acumulada · {league}',
    ext: 'Clasificación estórica acumulá · {league}',
    en: 'All-time standings · {league}',
  },
  palmares_empty: {
    es: 'Aún no hay temporadas puntuadas en esta liga.',
    ca: 'Encara no hi ha temporades puntuades en aquesta lliga.',
    ext: 'Toavía no hay temporás puntuás en esta liga.',
    en: 'No scored seasons in this league yet.',
  },
  palmares_col_titles: { es: 'Títulos', ca: 'Títols', ext: 'Títulus', en: 'Titles' },
  palmares_col_total_pts: { es: 'Pts totales', ca: 'Pts totals', ext: 'Pts totalis', en: 'Total pts' },
  palmares_col_best_year: { es: 'Mejor año', ca: 'Millor any', ext: 'Mejol añu', en: 'Best year' },
  palmares_col_race_wins: { es: 'Vic. carrera', ca: 'Vic. cursa', ext: 'Vic. carrera', en: 'Race wins' },
  palmares_col_mazepins: { es: 'Mazepins', ca: 'Mazepins', ext: 'Mazepins', en: 'Mazepins' },
  palmares_by_season: {
    es: 'Palmarés por temporada ({count})',
    ca: 'Palmarès per temporada ({count})',
    ext: 'Palmarés por temporá ({count})',
    en: 'Champions by season ({count})',
  },
  palmares_explore_year: { es: 'Explorar {year}', ca: 'Explorar {year}', ext: 'Esploral {year}', en: 'Explore {year}' },

  /* --- LEAGUES PANEL --- */
  leagues_subtitle: {
    es: 'Compite en ligas privadas por invitación o únete a campeonatos públicos abiertos.',
    ca: 'Competeix en lligues privades per invitació o uneix-te a campionats públics oberts.',
    ext: 'Compiti en ligas privás por invitación o úneti a campeonatus públicus abiertus.',
    en: 'Compete in invite-only private leagues or join open public championships.',
  },
  league_code_placeholder: {
    es: 'Código (ej. SUR-26F)',
    ca: 'Codi (ex. SUR-26F)',
    ext: 'Códigu (ej. SUR-26F)',
    en: 'Code (e.g. SUR-26F)',
  },
  join_btn: { es: 'Unirme', ca: "Unir-m'hi", ext: 'Unilmi', en: 'Join' },
  new_league_btn: { es: 'Nueva liga', ca: 'Nova lliga', ext: 'Nueva liga', en: 'New league' },
  create_league_title: { es: 'Crear nueva liga', ca: 'Crear nova lliga', ext: 'Creal nueva liga', en: 'Create new league' },
  league_name_label: { es: 'Nombre de la liga', ca: 'Nom de la lliga', ext: 'Nombri de la liga', en: 'League name' },
  league_name_placeholder: {
    es: 'Ej. Porra paddock {year}',
    ca: 'Ex. Porra pàdoc {year}',
    ext: 'Ej. Porra paddock {year}',
    en: 'e.g. Paddock league {year}',
  },
  league_desc_label: { es: 'Descripción', ca: 'Descripció', ext: 'Descrición', en: 'Description' },
  optional_label: { es: '(opcional)', ca: '(opcional)', ext: '(ocional)', en: '(optional)' },
  league_desc_placeholder: {
    es: 'Ej. Liga de colegas · el último paga las cañas',
    ca: "Ex. Lliga d'amics · l'últim paga les canyes",
    ext: 'Ej. Liga de colegas · el últimu paga las cañas',
    en: 'e.g. Mates league · last place buys the round',
  },
  league_access_type: { es: 'Tipo de acceso', ca: "Tipus d'accés", ext: 'Tipu d’acesu', en: 'Access type' },
  league_access_private_desc: {
    es: 'Entrada solo con código de invitación y plazas limitadas (sus puntos son públicos en solo lectura).',
    ca: "Accés només amb codi d'invitació i places limitades (els seus punts són públics en només lectura).",
    ext: 'Entrá namás con códigu d’invitación y plaças limitás (los sus puntus son públicus en solu letura).',
    en: 'Join by invite code only with a player cap (standings remain publicly viewable in read-only mode).',
  },
  league_access_public_desc: {
    es: 'Visible en el directorio público y abierta a todo el mundo sin límite.',
    ca: 'Visible al directori públic i oberta a tothom sense límit.',
    ext: 'Visibli en el diretoriu públicu y abierta a tol mundu sin límiti.',
    en: 'Listed in the public directory and open to everyone with unlimited seats.',
  },
  visibility_private: { es: 'Privada', ca: 'Privada', ext: 'Privá', en: 'Private' },
  visibility_public: { es: 'Pública', ca: 'Pública', ext: 'Pública', en: 'Public' },
  seats_count: { es: '{count} plazas', ca: '{count} places', ext: '{count} plaças', en: '{count} seats' },
  seats_infinite: { es: '∞ plazas', ca: '∞ places', ext: '∞ plaças', en: '∞ seats' },
  decrease_seats: { es: 'Reducir plazas', ca: 'Reduir places', ext: 'Reducil plaças', en: 'Decrease seats' },
  increase_seats: { es: 'Aumentar plazas', ca: 'Augmentar places', ext: 'Aumental plaças', en: 'Increase seats' },
  league_presession_title: {
    es: 'Visibilidad antes del inicio de sesión',
    ca: "Visibilitat abans de l'inici de sessió",
    ext: 'Visibiliá antis del empiçu de sesión',
    en: 'Pre-session visibility',
  },
  league_presession_pf_desc: {
    es: 'Parque cerrado: las porras rivales quedan ocultas hasta la hora oficial de inicio.',
    ca: "Parc tancat: les porres rivals queden ocultes fins a l'hora oficial d'inici.",
    ext: 'Parqui cerrau: las porras rivalis quean ocultas hasta la hora oficial d’empiçu.',
    en: 'Parc fermé: rival picks stay hidden until the official start time.',
  },
  league_presession_open_desc: {
    es: 'Porras abiertas: los pronósticos enviados se muestran al instante en el historial.',
    ca: "Porres obertes: els pronòstics enviats es mostren a l'instant a l'historial.",
    ext: 'Porras abiertas: los pronósticus enviaus se muestran al istanti en el estorial.',
    en: 'Open picks: submitted predictions appear immediately in the history.',
  },
  league_anticopy_title: {
    es: 'Regla anti-copia del 75 %',
    ca: 'Regla anticòpia del 75 %',
    ext: 'Regla anti-copia del 75 %',
    en: '75% anti-copying rule',
  },
  league_anticopy_desc: {
    es: 'Impide enviar una porra con un 75 % o más de coincidencias con otro jugador de la liga.',
    ca: 'Impedeix enviar una porra amb un 75 % o més de coincidències amb un altre jugador de la lliga.',
    ext: 'Impíi envial una porra con un 75 % o más de coincidencias con otru jugaol de la liga.',
    en: 'Blocks submissions matching 75% or more of another player’s picks in the league.',
  },
  league_anticopy_limit_desc: {
    es: 'No disponible en ligas de más de 10 jugadores o públicas.',
    ca: 'No disponible en lligues de més de 10 jugadors o públiques.',
    ext: 'No disponibli en ligas de más de 10 jugaolis o públicas.',
    en: 'Unavailable on public leagues or leagues with more than 10 players.',
  },
  league_spectators_title: {
    es: 'Permitir espectadores invitados',
    ca: 'Permetre espectadors convidats',
    ext: 'Permitil espetaolis invitaus',
    en: 'Allow guest spectators',
  },
  league_spectators_desc: {
    es: 'Cualquiera con el enlace podrá consultar la clasificación en solo lectura.',
    ca: 'Qualsevol amb l’enllaç podrà consultar la classificació en mode només lectura.',
    ext: 'Cualquiera con el enlaci podrá consultal la clasificación en solu letura.',
    en: 'Anyone with the link can view standings in read-only mode.',
  },
  creating_btn: { es: 'Creando...', ca: 'Creant...', ext: 'Creandu...', en: 'Creating...' },
  create_league_btn: { es: 'Crear liga', ca: 'Crear lliga', ext: 'Creal liga', en: 'Create league' },
  league_name_min_err: {
    es: 'El nombre de la liga debe tener al menos 2 caracteres.',
    ca: 'El nom de la lliga ha de tenir almenys 2 caràcters.',
    ext: 'El nombri de la liga ebi tenel al menus 2 carateris.',
    en: 'League name must be at least 2 characters.',
  },
  league_created_ok: {
    es: 'Liga creada correctamente.',
    ca: 'Lliga creada correctament.',
    ext: 'Liga creá corretamenti.',
    en: 'League created successfully.',
  },
  league_joined_ok: {
    es: 'Te has unido a la liga.',
    ca: "T'has unit a la lliga.",
    ext: 'T’has uníu a la liga.',
    en: 'You joined the league.',
  },
  league_joined_named_ok: {
    es: 'Te has unido a «{name}».',
    ca: 'T’has unit a «{name}».',
    ext: 'T’has uníu a «{name}».',
    en: 'You joined “{name}”.',
  },
  league_deleted_ok: {
    es: 'Liga «{name}» eliminada permanentemente.',
    ca: 'Lliga «{name}» eliminada permanentment.',
    ext: 'Liga «{name}» esborrá pa siempri.',
    en: 'League “{name}” permanently deleted.',
  },
  league_invite_share_text: {
    es: 'Únete a mi porra de F1 «{name}»\nCódigo: {code}\n{url}',
    ca: 'Uneix-te a la meva porra de F1 «{name}»\nCodi: {code}\n{url}',
    ext: 'Úneti a la mi porra de F1 «{name}»\nCódigu: {code}\n{url}',
    en: 'Join my F1 predictions league “{name}”\nCode: {code}\n{url}',
  },
  my_leagues_title: { es: 'Mis ligas', ca: 'Les meves lligues', ext: 'Las mis ligas', en: 'My leagues' },
  visible_leagues_title: { es: 'Ligas visibles', ca: 'Lligues visibles', ext: 'Ligas visiblis', en: 'Visible leagues' },
  no_leagues_yet: {
    es: 'Todavía no formas parte de ninguna liga. Crea una nueva o únete a una liga pública abajo.',
    ca: 'Encara no formes part de cap lliga. Crea’n una de nova o uneix-te a una lliga pública a sota.',
    ext: 'Toavía no formas parti de ninguna liga. Crea una nueva o úneti a una liga pública abaju.',
    en: 'You are not in any leagues yet. Create one or join a public league below.',
  },
  active_badge: { es: '● Activa', ca: '● Activa', ext: '● Ativa', en: '● Active' },
  admin_badge: { es: 'Admin', ca: 'Admin', ext: 'Admin', en: 'Admin' },
  pilots_count_suffix: { es: 'pilotos', ca: 'pilots', ext: 'pilotus', en: 'drivers' },
  anticopy_short: { es: 'Anti-copia 75 %', ca: 'Anticòpia 75 %', ext: 'Anti-copia 75 %', en: '75% anti-copy' },
  copied_btn: { es: 'Copiado', ca: 'Copiat', ext: 'Copiau', en: 'Copied' },
  invite_btn: { es: 'Invitar', ca: 'Convidar', ext: 'Invital', en: 'Invite' },
  league_admin_section: {
    es: 'Ajustes de administración · {name}',
    ca: "Configuració d'administració · {name}",
    ext: 'Ajustis d’aministración · {name}',
    en: 'Admin settings · {name}',
  },
  league_presession_short: {
    es: 'Visibilidad pre-sesión',
    ca: 'Visibilitat presessió',
    ext: 'Visibiliá pre-sesión',
    en: 'Pre-session visibility',
  },
  league_presession_switch_desc: {
    es: 'Cambia entre parque cerrado y porras abiertas en cualquier momento.',
    ca: 'Canvia entre parc tancat i porres obertes en qualsevol moment.',
    ext: 'Cambia entri parqui cerrau y porras abiertas en cualquier momentu.',
    en: 'Switch between parc fermé and open picks at any time.',
  },
  league_anticopy_short_desc: {
    es: 'Bloquea pronósticos demasiado parecidos a los ya enviados.',
    ca: 'Bloqueja pronòstics massa semblants als ja enviats.',
    ext: 'Bloquea pronósticus mu parecíus a los ya enviaus.',
    en: 'Blocks predictions that are too similar to existing entries.',
  },
  league_max_seats: { es: 'Plazas máximas', ca: 'Places màximes', ext: 'Plaças másimas', en: 'Maximum seats' },
  league_seats_occupied: {
    es: 'Actualmente {count} de {max} ocupadas.',
    ca: 'Actualment {count} de {max} ocupades.',
    ext: 'Atualmenti {count} de {max} ocupás.',
    en: 'Currently {count} of {max} taken.',
  },
  league_invite_code: { es: 'Código de invitación', ca: "Codi d'invitació", ext: 'Códigu d’invitación', en: 'Invite code' },
  regenerate_btn: { es: 'Regenerar', ca: 'Regenerar', ext: 'Regeneral', en: 'Regenerate' },
  league_members_title: {
    es: 'Pilotos inscritos ({count})',
    ca: 'Pilots inscrits ({count})',
    ext: 'Pilotus inscritus ({count})',
    en: 'Registered drivers ({count})',
  },
  legacy_pending_login: {
    es: '(histórico · pendiente de login)',
    ca: '(històric · pendent de sessió)',
    ext: '(estóricu · pendienti de login)',
    en: '(historical · awaiting sign-in)',
  },
  link_manually: {
    es: 'Vincular manualmente...',
    ca: 'Vincular manualment...',
    ext: 'Vinculal manualmenti...',
    en: 'Link manually...',
  },
  kick_member_title: { es: 'Expulsar de la liga', ca: 'Expulsar de la lliga', ext: 'Espulsal de la liga', en: 'Remove from league' },
  creator_badge: { es: 'Creador', ca: 'Creador', ext: 'Creaol', en: 'Creator' },
  delete_league_btn: { es: 'Eliminar liga', ca: 'Eliminar lliga', ext: 'Esborral liga', en: 'Delete league' },
  public_leagues_title: {
    es: 'Ligas públicas ({count})',
    ca: 'Lligues públiques ({count})',
    ext: 'Ligas públicas ({count})',
    en: 'Public leagues ({count})',
  },
  no_public_leagues: {
    es: 'Aún no hay ligas públicas abiertas.',
    ca: 'Encara no hi ha lligues públiques obertes.',
    ext: 'Toavía no hay ligas públicas abiertas.',
    en: 'No open public leagues yet.',
  },
  view_btn: { es: 'Ver', ca: 'Veure', ext: 'Vel', en: 'View' },
  joined_badge: { es: 'Inscrito', ca: 'Inscrit', ext: 'Inscritu', en: 'Joined' },

  /* --- HARDENED DELETE LEAGUE MODAL --- */
  delete_modal_kicker: {
    es: 'ZONA DE PELIGRO · ACCIÓN IRREVERSIBLE',
    ca: 'ZONA DE PERILL · ACCIÓ IRREVERSIBLE',
    ext: 'ZONA DE PELIGRU · ACIÓN IRREVERSIBLI',
    en: 'DANGER ZONE · IRREVERSIBLE ACTION',
  },
  delete_modal_title: {
    es: 'Eliminar liga permanentemente',
    ca: 'Eliminar lliga permanentment',
    ext: 'Esborral liga pa siempri',
    en: 'Permanently delete league',
  },
  delete_modal_warning: {
    es: 'Vas a borrar «{name}» ({count} pilotos · código {code}). Se eliminarán de forma definitiva todas sus porras históricas, ajustes y puntuación global. Esta operación NO se puede deshacer.',
    ca: 'Estàs a punt d’esborrar «{name}» ({count} pilots · codi {code}). S’eliminaran definitivament totes les seves porres històriques, configuració i puntuació global. Aquesta operació NO es pot desfer.',
    ext: 'Vas a esborral «{name}» ({count} pilotus · códigu {code}). Se quitarán pa siempri toas las sus porras estóricas, ajustis y puntuación global. Esta operación NO se puei deshacil.',
    en: 'You are about to delete “{name}” ({count} drivers · code {code}). All historical predictions, settings, and global standings for this league will be permanently removed. This CANNOT be undone.',
  },
  delete_modal_check_label: {
    es: 'Entiendo que se borrarán para siempre la liga y todo su historial de porras.',
    ca: 'Entenc que s’esborraran per sempre la lliga i tot el seu historial de porres.',
    ext: 'Entiendu que se van a esborral pa siempri la liga y tol su estorial de porras.',
    en: 'I understand that this league and its entire prediction history will be permanently erased.',
  },
  delete_modal_type_label: {
    es: 'Para confirmar, escribe exactamente el nombre de la liga:',
    ca: 'Per confirmar, escriu exactament el nom de la lliga:',
    ext: 'Pa confirmal, escribi esatamenti el nombri de la liga:',
    en: 'To confirm, type the exact league name:',
  },
  delete_modal_match_ok: {
    es: 'Nombre confirmado',
    ca: 'Nom confirmat',
    ext: 'Nombri confirmau',
    en: 'Name confirmed',
  },
  delete_modal_wait_btn: {
    es: 'Espera {seconds}s para confirmar',
    ca: 'Espera {seconds}s per confirmar',
    ext: 'Espera {seconds}s pa confirmal',
    en: 'Wait {seconds}s to confirm',
  },
  delete_modal_confirm_btn: {
    es: 'Eliminar liga definitivamente',
    ca: 'Eliminar lliga definitivament',
    ext: 'Esborral liga pa siempri',
    en: 'Delete league permanently',
  },
  delete_modal_deleting: {
    es: 'Eliminando...',
    ca: 'Eliminant...',
    ext: 'Esborrandu...',
    en: 'Deleting...',
  },

  /* --- ADMIN RACE CONTROL --- */
  admin_active_season: { es: 'Temporada activa', ca: 'Temporada activa', ext: 'Temporá ativa', en: 'Active season' },
  admin_active_season_desc: {
    es: 'Cambia de temporada para consultar archivos históricos o arrancar el nuevo año.',
    ca: "Canvia de temporada per consultar arxius històrics o començar l'any nou.",
    ext: 'Cambia de temporá pa consultal archivus estóricus o arrancal el añu nuevu.',
    en: 'Switch seasons to browse historical archives or kick off a new year.',
  },
  admin_sync_title: {
    es: 'Sincronizar con OpenF1',
    ca: 'Sincronitzar amb OpenF1',
    ext: 'Sincronizal con OpenF1',
    en: 'Synchronise with OpenF1',
  },
  admin_sync_desc: {
    es: 'Actualiza calendario, horarios de cierre, fotos de pilotos y resultados finalizados.',
    ca: 'Actualitza calendari, horaris de tancament, fotos de pilots i resultats finalitzats.',
    ext: 'Atualiza calendariu, horarius de cierri, fotus de pilotus y resultaus finalizaus.',
    en: 'Updates calendar, lock timings, driver headshots, and completed results.',
  },
  admin_syncing: { es: 'Sincronizando...', ca: 'Sincronitzant...', ext: 'Sincronizandu...', en: 'Synchronising...' },
  admin_sync_btn: { es: 'Sincronizar {year}', ca: 'Sincronitzar {year}', ext: 'Sincronizal {year}', en: 'Sync {year}' },
  admin_sync_connecting: {
    es: 'Conectando con OpenF1...',
    ca: 'Connectant amb OpenF1...',
    ext: 'Conetandu con OpenF1...',
    en: 'Connecting to OpenF1...',
  },
  admin_sync_ok: {
    es: 'Temporada {year} sincronizada: {gps} GPs, {drivers} pilotos, {results} resultados.',
    ca: 'Temporada {year} sincronitzada: {gps} GPs, {drivers} pilots, {results} resultats.',
    ext: 'Temporá {year} sincronizá: {gps} GPs, {drivers} pilotus, {results} resultaus.',
    en: '{year} season synchronised: {gps} GPs, {drivers} drivers, {results} results.',
  },
  admin_translations_title: {
    es: 'Traducciones privadas',
    ca: 'Traduccions privades',
    ext: 'Traducionis privás',
    en: 'Private translations',
  },
  admin_translations_desc: {
    es: 'Sube tu translations.json a Firestore sin exponerlo en el repositorio.',
    ca: 'Puja el teu translations.json a Firestore sense exposar-lo al repositori.',
    ext: 'Subi tu translations.json a Firestore sin esponelu en el repositoriu.',
    en: 'Upload your translations.json to Firestore without exposing it in the repository.',
  },
  admin_upload_json: { es: 'Subir JSON', ca: 'Pujar JSON', ext: 'Subil JSON', en: 'Upload JSON' },
  admin_translations_ok: {
    es: 'Traducciones privadas guardadas en Firestore (sin exponerlas en GitHub).',
    ca: 'Traduccions privades desades a Firestore (sense exposar-les a GitHub).',
    ext: 'Traducionis privás guardás en Firestore (sin esponelas en GitHub).',
    en: 'Private translations saved to Firestore (not exposed on GitHub).',
  },
  admin_invalid_json: { es: 'JSON inválido: {msg}', ca: 'JSON no vàlid: {msg}', ext: 'JSON no válidu: {msg}', en: 'Invalid JSON: {msg}' },
  admin_import_csv_title: {
    es: 'Importar CSV de Google Sheets',
    ca: 'Importar CSV de Google Sheets',
    ext: 'Importal CSV de Google Sheets',
    en: 'Import Google Sheets CSV',
  },
  admin_import_csv_desc: {
    es: 'Vuelca el histórico de {year} en la liga activa ({league}).',
    ca: "Aboca l'històric del {year} a la lliga activa ({league}).",
    ext: 'Vuelca el estóricu de {year} en la liga ativa ({league}).',
    en: 'Imports {year} historical predictions into the active league ({league}).',
  },
  admin_none_league: { es: 'ninguna', ca: 'cap', ext: 'ninguna', en: 'none' },
  admin_choose_csv: { es: 'Elegir CSV', ca: 'Triar CSV', ext: 'Elegil CSV', en: 'Choose CSV' },
  admin_import_ok: {
    es: 'Importados {rows} pronósticos ({sessions} sesiones) en «{league}».',
    ca: 'Importats {rows} pronòstics ({sessions} sessions) a «{league}».',
    ext: 'Importaus {rows} pronósticus ({sessions} sesionis) en «{league}».',
    en: 'Imported {rows} predictions ({sessions} sessions) into “{league}”.',
  },
  admin_backup_title: { es: 'Copia de seguridad', ca: 'Còpia de seguretat', ext: 'Copia de seguriá', en: 'Backup' },
  admin_backup_desc: {
    es: 'Exporta liga, resultados y pronósticos completos en JSON.',
    ca: 'Exporta lliga, resultats i pronòstics complets en JSON.',
    ext: 'Esporta liga, resultaus y pronósticus completus en JSON.',
    en: 'Exports the full league, results, and predictions as JSON.',
  },
  admin_download_json: { es: 'Descargar JSON', ca: 'Descarregar JSON', ext: 'Descargal JSON', en: 'Download JSON' },
  admin_overrides_title: {
    es: 'Overrides manuales (Mazepin, vuelta rápida y sanciones FIA)',
    ca: 'Correccions manuals (Mazepin, volta ràpida i sancions FIA)',
    ext: 'Ajustis manualis (Mazepin, güelta rápida y sancionis FIA)',
    en: 'Manual overrides (Mazepin, fastest lap, and FIA penalties)',
  },
  admin_top5_label: {
    es: 'Top-5 oficial (5 códigos separados por coma)',
    ca: 'Top-5 oficial (5 codis separats per coma)',
    ext: 'Top-5 oficial (5 códigus separaus por coma)',
    en: 'Official Top 5 (5 comma-separated codes)',
  },
  admin_note_label: { es: 'Nota', ca: 'Nota', ext: 'Nota', en: 'Note' },
  admin_note_placeholder: {
    es: 'Ej. Abandono vuelta 1 / Sanción +5s',
    ca: 'Ex. Abandonament volta 1 / Sanció +5s',
    ext: 'Ej. Abandonu güelta 1 / Sanción +5s',
    en: 'e.g. Lap 1 retirement / +5s penalty',
  },
  admin_save_override: { es: 'Guardar override', ca: 'Desar correcció', ext: 'Guardal ajusti', en: 'Save override' },
  admin_override_saved: {
    es: 'Override guardado para {gp} ({session}).',
    ca: 'Correcció desada per a {gp} ({session}).',
    ext: 'Ajusti guardau pa {gp} ({session}).',
    en: 'Override saved for {gp} ({session}).',
  },

  /* --- ERROR BOUNDARY --- */
  error_red_flag: {
    es: '🚩 Bandera roja · Error de interfaz',
    ca: '🚩 Bandera vermella · Error d’interfície',
    ext: '🚩 Bandera roja · Error d’interfaz',
    en: '🚩 Red flag · Interface error',
  },
  error_render_title: {
    es: 'Algo falló al renderizar la pantalla',
    ca: 'Alguna cosa ha fallat en carregar la pantalla',
    ext: 'Algu falló al cargal la pantalla',
    en: 'Something went wrong rendering this view',
  },
  error_reload_btn: { es: 'Recargar', ca: 'Recarregar', ext: 'Recargal', en: 'Reload' },
  error_clear_cache_btn: { es: 'Limpiar caché', ca: 'Netejar memòria cau', ext: 'Limpial caché', en: 'Clear cache' },

  /* --- PRIVACY & LEGAL --- */
  privacy_link: {
    es: 'Privacidad y aviso legal',
    ca: 'Privacitat i avís legal',
    ext: 'Privaciá y avisu legal',
    en: 'Privacy & legal notice',
  },
  privacy_login_note: {
    es: 'Al iniciar sesión aceptas nuestra',
    ca: 'En iniciar sessió acceptes la nostra',
    ext: 'Al inicial sesión acetas la nuestra',
    en: 'By signing in you agree to our',
  },
  privacy_title: {
    es: 'Política de privacidad y aviso legal',
    ca: 'Política de privacitat i avís legal',
    ext: 'Política de privaciá y avisu legal',
    en: 'Privacy policy & legal notice',
  },
  privacy_updated: {
    es: 'Proyecto personal sin ánimo de lucro · Contacto: {email}',
    ca: 'Projecte personal sense ànim de lucre · Contacte: {email}',
    ext: 'Proyetu personal sin ánimu de lucru · Contatu: {email}',
    en: 'Personal non-commercial project · Contact: {email}',
  },
  privacy_s1_title: {
    es: '1. Responsable y finalidad',
    ca: '1. Responsable i finalitat',
    ext: '1. Responsabli y finaliá',
    en: '1. Controller & purpose',
  },
  privacy_s1_body: {
    es: 'La carrera más surrealist es una aplicación web personal y gratuita para organizar porras de Fórmula 1. No tiene fines comerciales, no muestra publicidad y no vende ni cede datos a terceros. Para cualquier consulta relacionada con tus datos puedes escribir a {email}.',
    ca: 'La cursa més surrealist és una aplicació web personal i gratuïta per organitzar porres de Fórmula 1. No té fins comercials, no mostra publicitat i no ven ni cedeix dades a tercers. Per a qualsevol consulta relacionada amb les teves dades pots escriure a {email}.',
    ext: 'La carrera más surrealist es una aplicación web personal y de baldi pa organizal porras de Fórmula 1. No tieni finis comercialis, no saca publiciá y no vendi ni da datus a tercerus. Pa cualquier consulta sobri tus datus pueis escribil a {email}.',
    en: 'La carrera más surrealist is a free, personal web application for Formula 1 prediction leagues. It is non-commercial, carries no advertising, and never sells or shares personal data for marketing. For any data enquiry, contact {email}.',
  },
  privacy_s2_title: {
    es: '2. Qué datos recogemos',
    ca: '2. Quines dades recollim',
    ext: '2. Qué datus recogemus',
    en: '2. Data we collect',
  },
  privacy_s2_body: {
    es: 'Al iniciar sesión con Google (Firebase Authentication) guardamos tu correo electrónico (únicamente para autenticar tu cuenta y nunca visible a otros usuarios), tu identificador técnico, el nombre visible que elijas y tu código único de piloto de 3 letras, además de las ligas, pronósticos y puntuaciones que generes. No mostramos tu foto de perfil de Google.',
    ca: 'En iniciar sessió amb Google (Firebase Authentication) desem el teu correu electrònic (només per autenticar el compte i mai visible a altres usuaris), el teu identificador tècnic, el nom visible que triïs i el teu codi únic de pilot de 3 lletres, a més de les lligues, pronòstics i puntuacions que generis. No mostrem la teva foto de perfil de Google.',
    ext: 'Al inicial sesión con Google (Firebase Authentication) guardamus tu correu eletrónicu (namás pa autentical tu cuenta y nunca visibli a otrus usuarius), tu identificaol técnicu, el nombri visibli que elijas y tu códigu únicu de pilotu de 3 letras, amás de las ligas, pronósticus y puntuacionis que hagais. No sacamus tu fotu de perfil de Google.',
    en: 'When you sign in with Google (Firebase Authentication), we store your email address (strictly to authenticate your account and never shown to other users), your technical user ID, your chosen display name, and your unique 3-letter driver code, together with your leagues, predictions, and scores. We do not display your Google profile photo.',
  },
  privacy_s3_title: {
    es: '3. Qué información es pública',
    ca: '3. Quina informació és pública',
    ext: '3. Qué información es pública',
    en: '3. Publicly visible information',
  },
  privacy_s3_body: {
    es: 'Todas las ligas (públicas y privadas) muestran sus clasificaciones, puntuaciones, premios, palmarés y pronósticos en modo solo lectura; las ligas privadas únicamente restringen la entrada mediante código de invitación y respetan el parque cerrado hasta el inicio oficial de cada sesión. Tu código de 3 letras, tu nombre visible y tus puntuaciones son visibles en las ligas y en la clasificación global. Tu correo electrónico nunca es público.',
    ca: 'Totes les lligues (públiques i privades) mostren les classificacions, puntuacions, premis, palmarès i pronòstics en mode només lectura; les lligues privades només restringeixen l’entrada mitjançant codi d’invitació i respecten el parc tancat fins a l’inici oficial de cada sessió. El teu codi de 3 lletres, el teu nom visible i les puntuacions són visibles a les lligues i a la classificació global. El teu correu electrònic no és mai públic.',
    ext: 'Toas las ligas (públicas y privás) muestran las sus clasificacionis, puntuacionis, premius, palmarés y pronósticus en solu letura; las ligas privás namás restringin la entrá por códigu d’invitación y respetan el parqui cerrau hasta el empiçu oficial de cá sesión. Tu códigu de 3 letras, tu nombri visibli y tus puntuacionis se ven en las ligas y en la clasificación global. Tu correu eletrónicu nunca es públicu.',
    en: 'All leagues (both public and private) display standings, points, awards, hall of fame, and predictions in read-only mode; private leagues restrict joining via invite code and honour parc fermé until each session starts. Your 3-letter code, chosen display name, and scores appear on league and global leaderboards. Your email address is never public.',
  },
  privacy_s4_title: {
    es: '4. Cookies, almacenamiento local y proveedores',
    ca: '4. Galetes, emmagatzematge local i proveïdors',
    ext: '4. Cookies, almacenamientu local y proveeolis',
    en: '4. Cookies, local storage & processors',
  },
  privacy_s4_body: {
    es: 'Esta web no utiliza cookies de seguimiento, analítica ni publicidad. Solo emplea almacenamiento local técnico del navegador (localStorage, sessionStorage y caché offline de Firestore) para recordar tu sesión, idioma y liga activa. Los datos se alojan en Google Firebase (Authentication, Cloud Firestore y Hosting). Los datos deportivos proceden de la API pública OpenF1, a la que no se envía ningún dato personal.',
    ca: 'Aquest web no utilitza galetes de seguiment, analítica ni publicitat. Només fa servir emmagatzematge local tècnic del navegador (localStorage, sessionStorage i memòria cau fora de línia de Firestore) per recordar la sessió, l’idioma i la lliga activa. Les dades s’allotgen a Google Firebase (Authentication, Cloud Firestore i Hosting). Les dades esportives provenen de l’API pública OpenF1, a la qual no s’envia cap dada personal.',
    ext: 'Esta web no gasta cookies de seguimientu, analítica ni publiciá. Namás usa almacenamientu local técnicu del navegaol (localStorage, sessionStorage y caché offline de Firestore) pa recordal tu sesión, idioma y liga ativa. Los datus s’alojan en Google Firebase (Authentication, Cloud Firestore y Hosting). Los datus deportivus vienin de la API pública OpenF1, a la que no se manda ningún datu personal.',
    en: 'This site uses no tracking, analytics, or advertising cookies. It only uses strictly necessary browser storage (localStorage, sessionStorage, and Firestore offline cache) to keep your session, language, and active league. Data is hosted on Google Firebase (Authentication, Cloud Firestore, and Hosting). Motorsport data comes from the public OpenF1 API, which receives no personal user data.',
  },
  privacy_s5_title: {
    es: '5. Tus derechos (RGPD)',
    ca: '5. Els teus drets (RGPD)',
    ext: '5. Tus derechus (RGPD)',
    en: '5. Your rights (GDPR)',
  },
  privacy_s5_body: {
    es: 'Puedes modificar tu nombre visible y tu código de piloto en cualquier momento desde tu perfil. Para ejercer tus derechos de acceso, rectificación o supresión completa de tu cuenta y datos, escribe a {email} desde el correo asociado a tu cuenta de Google.',
    ca: 'Pots modificar el teu nom visible i el teu codi de pilot en qualsevol moment des del perfil. Per exercir els teus drets d’accés, rectificació o supressió completa del compte i les dades, escriu a {email} des del correu associat al teu compte de Google.',
    ext: 'Pueis cambial tu nombri visibli y tu códigu de pilotu en cualquier momentu dendi tu perfil. Pa ejercel tus derechus d’acesu, retificación o esborrau completu de tu cuenta y datus, escribi a {email} dendi el correu asociau a tu cuenta de Google.',
    en: 'You may update your display name and 3-letter driver code at any time from your profile. To exercise your rights of access, rectification, or full deletion of your account and data, email {email} from the Google account used to sign in.',
  },
  privacy_s6_title: {
    es: '6. Aviso legal y marcas de terceros',
    ca: '6. Avís legal i marques de tercers',
    ext: '6. Avisu legal y marcas de tercerus',
    en: '6. Legal notice & third-party trademarks',
  },
  privacy_s6_body: {
    es: 'Esta plataforma es un proyecto amateur independiente y no oficial. No está afiliada, asociada, autorizada, respaldada ni conectada oficialmente con Formula 1, Formula One World Championship Limited, Formula One Management (FOM), la FIA ni con ninguno de sus equipos o pilotos.',
    ca: 'Aquesta plataforma és un projecte amateur independent i no oficial. No està afiliada, associada, autoritzada, avalada ni connectada oficialment amb Formula 1, Formula One World Championship Limited, Formula One Management (FOM), la FIA ni amb cap dels seus equips o pilots.',
    ext: 'Esta plataforma es un proyetu amateul independienti y no oficial. No está afiliá, asociá, autorizá, respaldá ni conetá oficialmenti con Formula 1, Formula One World Championship Limited, Formula One Management (FOM), la FIA ni con ninguno de los sus equipus o pilotus.',
    en: 'This platform is an independent, unofficial fan project. It is not affiliated, associated, authorised, endorsed by, or in any way officially connected with Formula 1, Formula One World Championship Limited, Formula One Management (FOM), the FIA, or any F1 teams or drivers.',
  },

  /* --- DIRECTORY FILTERS & SORT --- */
  leagues_directory_title: {
    es: 'Explorar ligas ({count})',
    ca: 'Explorar lligues ({count})',
    ext: 'Esploral ligas ({count})',
    en: 'Browse leagues ({count})',
  },
  leagues_filter_all: { es: 'Todas', ca: 'Totes', ext: 'Toas', en: 'All' },
  leagues_filter_public: { es: 'Públicas', ca: 'Públiques', ext: 'Públicas', en: 'Public' },
  leagues_filter_private: { es: 'Privadas', ca: 'Privades', ext: 'Privás', en: 'Private' },
  leagues_sort_popular: { es: 'Más activas', ca: 'Més actives', ext: 'Más ativas', en: 'Most popular' },
  leagues_sort_recent: { es: 'Recientes', ca: 'Recents', ext: 'Recientis', en: 'Recent' },
  leagues_sort_alpha: { es: 'A–Z', ca: 'A–Z', ext: 'A–Z', en: 'A–Z' },
  leagues_search_placeholder: {
    es: 'Buscar liga...',
    ca: 'Cercar lliga...',
    ext: 'Buscal liga...',
    en: 'Search leagues...',
  },
  invite_only_badge: {
    es: 'Solo invitación',
    ca: 'Només invitació',
    ext: 'Namás invitación',
    en: 'Invite only',
  },
  no_matching_leagues: {
    es: 'No hay ligas que coincidan con ese filtro.',
    ca: 'No hi ha lligues que coincideixin amb aquest filtre.',
    ext: 'No hay ligas que coincian con esi filtru.',
    en: 'No leagues match that filter.',
  },
  header_no_league: {
    es: 'Sin liga activa',
    ca: 'Sense lliga activa',
    ext: 'Sin liga ativa',
    en: 'No active league',
  },
  header_my_leagues_group: {
    es: 'Mis ligas',
    ca: 'Les meves lligues',
    ext: 'Mis ligas',
    en: 'My leagues',
  },
  header_explore_other_leagues: {
    es: 'Explorar otras ligas…',
    ca: 'Explorar altres lligues…',
    ext: 'Esploral otras ligas…',
    en: 'Browse other leagues…',
  },
  header_consulting_badge: {
    es: 'Consultando',
    ca: 'Consultant',
    ext: 'Consultandu',
    en: 'Viewing',
  },
  back_to_my_league: {
    es: 'Volver a mi liga',
    ca: 'Tornar a la meva lliga',
    ext: 'Volvel a mi liga',
    en: 'Back to my league',
  },
  exit_inspection_btn: {
    es: 'Cerrar vista',
    ca: 'Tancar vista',
    ext: 'Cerral vista',
    en: 'Close view',
  },
  inspecting_banner_text: {
    es: 'Modo solo lectura · Estás consultando «{name}» (no participas en esta liga).',
    ca: 'Mode només lectura · Estàs consultant «{name}» (no participes en aquesta lliga).',
    ext: 'Mou namás letura · Estás consultandu «{name}» (no participas nesta liga).',
    en: 'Read-only mode · You are viewing “{name}” (you are not a member of this league).',
  },
  inspecting_have_code_btn: {
    es: 'Tengo código',
    ca: 'Tinc codi',
    ext: 'Tengu códigu',
    en: 'I have a code',
  },
  join_this_league_btn: {
    es: 'Unirse a esta liga',
    ca: 'Unir-se a aquesta lliga',
    ext: 'Unisi a esta liga',
    en: 'Join this league',
  },
  no_active_league_title: {
    es: 'No tienes ninguna liga activa',
    ca: 'No tens cap lliga activa',
    ext: 'No tienis denguna liga ativa',
    en: 'You have no active league',
  },
  no_active_league_desc: {
    es: 'Únete a una liga existente, crea la tuya propia o elige cualquier liga del directorio para consultarla en modo solo lectura.',
    ca: 'Uneix-te a una lliga existent, crea la teva pròpia o tria qualsevol lliga del directori per consultar-la en mode només lectura.',
    ext: 'Úneti a una liga esistenti, crea la tuya propia o eligi cualquier liga del diretoriu pa consultala en mou namás letura.',
    en: 'Join an existing league, create your own, or pick any league from the directory to view it in read-only mode.',
  },
  no_active_league_guest_title: {
    es: 'Elige una liga para consultar',
    ca: 'Tria una lliga per consultar',
    ext: 'Eligi una liga pa consultal',
    en: 'Choose a league to view',
  },
  no_active_league_guest_desc: {
    es: 'Estás navegando sin sesión. Explora el directorio para consultar cualquier liga en modo solo lectura o revisa la clasificación global.',
    ca: 'Estàs navegant sense sessió. Explora el directori per consultar qualsevol lliga en mode només lectura o consulta la classificació global.',
    ext: 'Estás navegandu sin sesión. Esplora el diretoriu pa consultal cualquier liga en mou namás letura o mira la clasificación global.',
    en: 'You are browsing without signing in. Explore the directory to view any league in read-only mode or check the global standings.',
  },
  go_to_global_btn: {
    es: 'Ver clasificación global',
    ca: 'Veure classificació global',
    ext: 'Vel clasificación global',
    en: 'View global standings',
  },
  inspect_btn: {
    es: 'Consultar',
    ca: 'Consultar',
    ext: 'Consultal',
    en: 'View',
  },
  activate_btn: {
    es: 'Activar',
    ca: 'Activar',
    ext: 'Atival',
    en: 'Set active',
  },
  in_my_leagues_badge: {
    es: 'En mis ligas',
    ca: 'A les meves lligues',
    ext: 'En mis ligas',
    en: 'In my leagues',
  },
  guest_leagues_notice: {
    es: 'Inicia sesión para crear tu propia liga, unirte con código de invitación o participar en ligas públicas.',
    ca: "Inicia sessió per crear la teva pròpia lliga, unir-te amb codi d'invitació o participar en lligues públiques.",
    ext: "Inicia sesión pa creal tu propia liga, uniti con códigu d'invitación o participal en ligas públicas.",
    en: 'Sign in to create your own league, join with an invite code, or join public leagues.',
  },
  inspecting_submit_hint: {
    es: 'Estás consultando esta liga en modo solo lectura. Vuelve a tu liga activa para enviar tu pronóstico o únete desde Ligas.',
    ca: 'Estàs consultant aquesta lliga en mode només lectura. Torna a la teva lliga activa per enviar el pronòstic o uneix-te des de Lligues.',
    ext: 'Estás consultandu esta liga en mou namás letura. Vuelvi a tu liga ativa pa envial tu pronósticu o úneti dendi Ligas.',
    en: 'You are viewing this league in read-only mode. Switch back to your active league to submit picks, or join from Leagues.',
  },
  league_already_member: {
    es: 'Ya formas parte de «{name}».',
    ca: 'Ja formes part de «{name}».',
    ext: 'Ya formas parti de «{name}».',
    en: 'You are already a member of “{name}”.',
  },
  league_details_title: {
    es: 'Nombre y descripción',
    ca: 'Nom i descripció',
    ext: 'Nombri y descrición',
    en: 'Name and description',
  },
  league_details_saved_ok: {
    es: 'Datos de la liga actualizados.',
    ca: 'Dades de la lliga actualitzades.',
    ext: 'Datus de la liga atualizaus.',
    en: 'League details updated.',
  },

  /* --- SHARED MISC --- */
  err_duplicate: {
    es: 'Error: Pilotos duplicados',
    ca: 'Error: Pilots duplicats',
    ext: 'Error: Pilotus duplicaus',
    en: 'Error: duplicate drivers',
  },
  err_similarity_prefix: {
    es: 'PORRA BLOQUEADA: Tu porra tiene ',
    ca: 'PORRA BLOQUEJADA: La teva porra té ',
    ext: 'PORRA BLOQUEÁ: Tu porra tieni ',
    en: 'PICKS BLOCKED: your entry shares ',
  },
  err_similarity_mid: {
    es: ' coincidencias con la de ',
    ca: ' coincidències amb la de ',
    ext: ' coincidencias con la de ',
    en: ' picks with ',
  },
  err_similarity_max: {
    es: ' (máximo permitido: ',
    ca: ' (màxim permès: ',
    ext: ' (másimu permitíu: ',
    en: ' (maximum allowed: ',
  },
  err_similarity_suffix: {
    es: '). El reglamento prohíbe un 75 % o más de similitud.',
    ca: '). El reglament prohibeix un 75 % o més de similitud.',
    ext: '). El reglamentu proíbi un 75 % o más de similitu.',
    en: '). The rules forbid 75% or higher similarity.',
  },
  notify_updated: { es: 'Porra actualizada', ca: 'Porra actualitzada', ext: 'Porra atualizá', en: 'Picks updated' },
  notify_submitted: { es: 'Porra enviada', ca: 'Porra enviada', ext: 'Porra enviá', en: 'Picks submitted' },
  current_gp: { es: 'GP actual', ca: 'GP actual', ext: 'GP atual', en: 'Current GP' },
  guest_notice: {
    es: 'Estás como espectador. Inicia sesión con Google y únete a una liga para enviar pronósticos.',
    ca: 'Estàs com a espectador. Inicia sessió amb Google i uneix-te a una lliga per enviar pronòstics.',
    ext: 'Estás comu espetaol. Inicia sesión con Google y úneti a una liga pa envial pronósticus.',
    en: 'You are browsing as a spectator. Sign in with Google and join a league to submit picks.',
  },
  screenshot_btn: { es: 'Compartir', ca: 'Compartir', ext: 'Compartil', en: 'Share' },
  parc_ferme_badge: { es: 'Parque cerrado', ca: 'Parc tancat', ext: 'Parqui cerrau', en: 'Parc fermé' },
  open_bets_badge: { es: 'Porras abiertas', ca: 'Porres obertes', ext: 'Porras abiertas', en: 'Open picks' },
  session_locked: {
    es: 'Sesión cerrada (semáforo apagado)',
    ca: 'Sessió tancada (semàfor apagat)',
    ext: 'Sesión cerrá (semáforu apagau)',
    en: 'Session locked (lights out)',
  },
  parc_ferme_hidden: {
    es: 'PARQUE CERRADO ACTIVO · Las predicciones de los rivales se revelarán automáticamente al inicio de la sesión.',
    ca: "PARC TANCAT ACTIU · Les prediccions dels rivals es revelaran automàticament a l'inici de la sessió.",
    ext: 'PARQUI CERRAU ATIVU · Las predicionis de los rivalis se revelarán automáticamenti al empiçu de la sesión.',
    en: 'PARC FERMÉ ACTIVE · Rival predictions will be revealed automatically when the session starts.',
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
  if (lang === 'en') return 'en-GB';
  return 'es-ES';
}
