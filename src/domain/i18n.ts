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
  app_title: {
    es: 'LA CARRERA MÁS SURREALIST',
    ca: 'LA CURSA MÉS SURREALIST',
    ext: 'LA CARRERA MÁS SURREALIST',
  },
  panel_title: { es: 'Panel de control', ca: 'Panell de control', ext: 'Panel de control' },
  code_label: { es: 'Código', ca: 'Codi', ext: 'Códigu' },
  data_source: {
    es: 'Datos oficiales de OpenF1.',
    ca: "Dades oficials d'OpenF1.",
    ext: "Datus oficialis d'OpenF1.",
  },
  tab_submit: { es: 'Enviar pronóstico', ca: 'Enviar pronòstic', ext: 'Envial pronósticu' },
  tab_standings: { es: 'Clasificación', ca: 'Classificació', ext: 'Clasificación' },
  tab_evolution: { es: 'Evolución', ca: 'Evolució', ext: 'Evolución' },
  tab_h2h: { es: 'Cara a cara', ca: 'Cara a cara', ext: 'Cara a cara' },
  tab_awards: { es: 'Premios', ca: 'Premis', ext: 'Premius' },
  tab_heatmap: { es: 'Heatmap', ca: 'Heatmap', ext: 'Heatmap' },
  tab_history: { es: 'Historial', ca: 'Historial', ext: 'Estorial' },
  tab_rules: { es: 'Reglamento', ca: 'Reglament', ext: 'Reglamentu' },
  tab_leagues: { es: 'Ligas', ca: 'Lligues', ext: 'Ligas' },
  tab_palmares: { es: 'Palmarés', ca: 'Palmarès', ext: 'Palmarés' },
  tab_admin: { es: 'Dirección FIA', ca: 'Direcció FIA', ext: 'Direción FIA' },

  new_porra: { es: 'Nueva porra', ca: 'Nova porra', ext: 'Nueva porra' },
  gp_label: { es: 'Gran Premio', ca: 'Gran Premi', ext: 'Gran Premiu' },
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
  extras_label: { es: 'Extras de Carrera', ca: 'Extres de Cursa', ext: 'Estras de Carrera' },
  fast_lap: { es: 'Vuelta rápida', ca: 'Volta ràpida', ext: 'Güelta rápida' },
  mazepin_prize: { es: 'Premio Mazepin', ca: 'Premi Mazepin', ext: 'Premiu Mazepin' },
  submit_btn: { es: 'ENVIAR PORRA', ca: 'ENVIAR PORRA', ext: 'ENVIAL PORRA' },
  update_btn: { es: 'ACTUALIZAR PORRA', ca: 'ACTUALITZAR PORRA', ext: 'ATUALIZAL PORRA' },
  world_title: { es: 'Mundial', ca: 'Mundial', ext: 'Mundial' },
  analysis_title: { es: 'Análisis GP', ca: 'Anàlisi GP', ext: 'Análisis GP' },
  select_gp: { es: 'Seleccionar Gran Premio', ca: 'Seleccionar Gran Premi', ext: 'Selecional Gran Premiu' },
  scope_me: { es: 'Solo yo', ca: 'Només jo', ext: 'Solu yo' },
  scope_all: { es: 'Todos', ca: 'Tothom', ext: 'Tos' },
  col_rank: { es: '#', ca: '#', ext: '#' },
  col_pilot: { es: 'PILOTO', ca: 'PILOT', ext: 'PILOTU' },
  col_pts: { es: 'PTS', ca: 'PTS', ext: 'PTS' },
  no_data: { es: 'Sin datos para este GP.', ca: 'Sense dades per a aquest GP.', ext: 'Sin datus pa esti GP.' },
  result_label: { es: 'RESULTADO', ca: 'RESULTAT', ext: 'RESULTAU' },
  porra_label: { es: 'PORRA', ca: 'PORRA', ext: 'PORRA' },
  waiting_results: {
    es: 'Esperando resultados oficiales...',
    ca: 'Esperant resultats oficials...',
    ext: 'Esperandu resultaus oficialis...',
  },
  pts_suffix: { es: 'pts', ca: 'pts', ext: 'pts' },
  scoring_title: { es: 'Puntuación', ca: 'Puntuació', ext: 'Puntuación' },
  scoring_intro: {
    es: 'A continuación, se resume la obtención de puntos para cada una de las sesiones del fin de semana. Recuerda que para acertar la posición exacta, el piloto de tu porra debe coincidir exactamente con la posición final real. El semiacierto se da cuando tu piloto puntúa en el top-5, pero en un puesto distinto al que predijiste.',
    ca: "A continuació, es resumeix l'obtenció de punts per a cadascuna de les sessions del cap de setmana. Recorda que per encertar la posició exacta, el pilot de la teva porra ha de coincidir exactament amb la posició final real. L'encert parcial es dona quan el teu pilot puntua al top-5, però en una posició diferent a la que vas predir.",
    ext: "Aquí s'esplica cómu se dan los puntus en cá una de las sesionis del fin de semana. Alcuérdate de que pa acertal la posición esata, el pilotu de tu porra ebi coinciil esatamenti con la posición final real. El semiaciertu se da cuandu tu pilotu puntúa en el top-5, peru en un puestu distintu al que predijisti.",
  },
  rule_race: {
    es: '6 puntos por posición exacta · 2 puntos por semiacierto · +3 puntos Premio Mazepin · +1 punto Vuelta rápida',
    ca: '6 punts per posició exacta · 2 punts per encert parcial · +3 punts Premi Mazepin · +1 punt Volta ràpida',
    ext: '6 puntus por posición esata · 2 puntus por semiaciertu · +3 puntus Premiu Mazepin · +1 puntu Güelta rápida',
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
  evolution_title: { es: 'Evolución del campeonato', ca: 'Evolució del campionat', ext: 'Evolución del campeonatu' },
  awards_title: { es: 'Premios divertidos', ca: 'Premis divertits', ext: 'Premius divertíus' },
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
  guest_notice: {
    es: 'Estás como espectador. Inicia sesión con Google y únete a una liga para enviar pronósticos.',
    ca: 'Estàs com a espectador. Inicia sessió amb Google i uneix-te a una lliga per enviar pronòstics.',
    ext: 'Estás comu espetaol. Inicia sesión con Google y úneti a una liga pa envial pronósticus.',
  },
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
  screenshot_btn: { es: 'Compartir', ca: 'Compartir', ext: 'Compartil' },
  parc_ferme_badge: { es: 'Parque Cerrado', ca: 'Parc Tancat', ext: 'Parqui Cerrau' },
  open_bets_badge: { es: 'Porras Abiertas', ca: 'Porres Obertes', ext: 'Porras Abiertas' },
  session_locked: {
    es: 'Sesión cerrada (Semáforo apagado)',
    ca: 'Sessió tancada (Semàfor apagat)',
    ext: 'Sesión cerrá (Semáforu apagau)',
  },
  parc_ferme_hidden: {
    es: 'PARQUE CERRADO ACTIVO · Las predicciones de los rivales se revelarán automáticamente al inicio de la sesión.',
    ca: "PARC TANCAT ACTIU · Les prediccions dels rivals es revelaran automàticament a l'inici de la sessió.",
    ext: 'PARQUI CERRAU ATIVU · Las predicionis de los rivalis se revelarán automáticamenti al empiçu de la sesión.',
  },
  login_google: { es: 'Salir a pista con Google', ca: 'Sortir a pista amb Google', ext: 'Salil a pista con Google' },
  enter_guest: { es: 'Entrar al paddock como invitado', ca: 'Entrar al pàdoc com a convidat', ext: 'Entral al paddock comu invitau' },
  logout: { es: 'Entrar al box', ca: 'Entrar a boxs', ext: 'Entral al box' },
};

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
  lang: string
): string {
  const defaultLang = bundle._config?.default ?? 'es';
  const entry = bundle[key];
  if (entry && typeof entry === 'object' && !('languages' in entry)) {
    const map = entry as Record<string, string>;
    if (map[lang]) return map[lang];
    if (map[defaultLang]) return map[defaultLang];
    if (map.es) return map.es;
  }
  return key;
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
