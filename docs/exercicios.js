// Menu de exercícios: Grupo muscular > Subcategoria > Exercício.
// Para mudar a lista, edite aqui. O histórico de cargas segue o nome, então o mesmo nome em dois grupos soma no mesmo histórico.
const EXERCICIOS = {
  'Peito': {
    'Peitoral superior': ['Supino inclinado com barra', 'Supino inclinado com halteres', 'Supino inclinado na máquina', 'Crucifixo inclinado', 'Crossover polia baixa'],
    'Peitoral médio': ['Supino reto com barra', 'Supino reto com halteres', 'Supino máquina', 'Crucifixo reto com halteres', 'Peck deck', 'Crossover polia média'],
    'Peitoral inferior': ['Supino declinado com barra', 'Supino declinado com halteres', 'Crossover polia alta', 'Paralelas com inclinação do tronco'],
  },
  'Costas': {
    'Dorsais': ['Puxada frontal aberta', 'Puxada frontal fechada', 'Puxada supinada', 'Barra fixa pronada', 'Barra fixa supinada', 'Pulldown', 'Remada unilateral'],
    'Trapézio': ['Encolhimento com halteres', 'Encolhimento com barra', 'Remada alta', 'Face pull'],
    'Romboides e região média': ['Remada curvada', 'Remada cavalinho', 'Remada baixa', 'Remada articulada', 'Crucifixo inverso'],
    'Lombar': ['Extensão lombar', 'Hiperextensão', 'Good morning'],
  },
  'Ombros': {
    'Deltoide anterior': ['Desenvolvimento com barra', 'Desenvolvimento com halteres', 'Desenvolvimento máquina', 'Elevação frontal com halteres', 'Elevação frontal na polia'],
    'Deltoide lateral': ['Elevação lateral com halteres', 'Elevação lateral na polia', 'Elevação lateral máquina', 'Remada alta'],
    'Deltoide posterior': ['Crucifixo inverso', 'Crucifixo inverso máquina', 'Face pull', 'Elevação posterior na polia'],
  },
  'Bíceps': {
    'Bíceps braquial': ['Rosca direta com barra', 'Rosca direta W', 'Rosca alternada', 'Rosca simultânea', 'Rosca concentrada', 'Rosca Scott', 'Rosca na polia'],
    'Braquial': ['Rosca martelo', 'Rosca martelo cruzada', 'Rosca inversa'],
  },
  'Tríceps': {
    'Cabeça longa': ['Tríceps francês', 'Tríceps testa', 'Tríceps acima da cabeça na polia', 'Tríceps unilateral acima da cabeça'],
    'Cabeça lateral': ['Tríceps corda', 'Tríceps barra reta', 'Tríceps coice', 'Tríceps máquina'],
    'Cabeça medial': ['Tríceps inverso na polia', 'Tríceps barra V', 'Tríceps corda'],
  },
  'Antebraços': {
    'Flexores': ['Flexão de punho com barra', 'Flexão de punho com halteres'],
    'Extensores': ['Extensão de punho com barra', 'Extensão de punho com halteres'],
    'Braquiorradial': ['Rosca inversa', 'Rosca martelo'],
  },
  'Quadríceps': {
    'Vasto lateral': ['Cadeira extensora', 'Agachamento', 'Leg press'],
    'Vasto medial': ['Cadeira extensora', 'Agachamento', 'Agachamento com calcanhares elevados'],
    'Reto femoral': ['Cadeira extensora', 'Sissy squat'],
  },
  'Posterior de coxa': {
    'Isquiotibiais': ['Mesa flexora', 'Cadeira flexora', 'Flexora em pé', 'Stiff com barra', 'Stiff com halteres', 'Levantamento terra romeno', 'Nordic curl'],
  },
  'Glúteos': {
    'Glúteo máximo': ['Elevação pélvica', 'Hip thrust', 'Agachamento profundo', 'Coice na polia', 'Glúteo máquina', 'Afundo'],
    'Glúteo médio e mínimo': ['Abdução de quadril máquina', 'Abdução na polia', 'Abdução com elástico', 'Caminhada lateral com elástico'],
  },
  'Panturrilhas': {
    'Gastrocnêmio': ['Panturrilha em pé', 'Panturrilha no leg press', 'Panturrilha no smith'],
    'Sóleo': ['Panturrilha sentada', 'Panturrilha sentada máquina'],
  },
  'Abdômen': {
    'Reto abdominal': ['Abdominal tradicional', 'Abdominal máquina', 'Abdominal infra', 'Elevação de pernas', 'Abdominal na polia'],
    'Oblíquos': ['Abdominal oblíquo', 'Russian twist', 'Woodchopper na polia', 'Prancha lateral'],
    'Transverso abdominal': ['Prancha frontal', 'Dead bug', 'Bird dog', 'Vacuum abdominal'],
  },
  'Cardio': {
    'Esteira': ['Caminhada', 'Caminhada inclinada', 'Corrida leve', 'Corrida intervalada'],
    'Bicicleta': ['Bicicleta ergométrica', 'Spinning', 'Bike intervalada'],
    'Outros equipamentos': ['Escada ergométrica', 'Elíptico', 'Remo ergométrico'],
  },
};
// Ilustrações do RepDB (repdb.co), usadas no app com crédito. Cada arquivo traz início e fim do movimento lado a lado.
const ILUSTRACOES = {
  'Supino inclinado com barra': 'incline-bench-press',
  'Supino inclinado com halteres': 'incline-db-press',
  'Crucifixo inclinado': 'incline-dumbbell-fly',
  'Supino reto com barra': 'bench-press',
  'Supino reto com halteres': 'db-bench-press',
  'Supino máquina': 'chest-press-machine',
  'Crucifixo reto com halteres': 'db-fly',
  'Peck deck': 'pec-deck',
  'Supino declinado com barra': 'decline-bench-press-barbell',
  'Supino declinado com halteres': 'decline-bench-press',
  'Paralelas com inclinação do tronco': 'dips',
  'Puxada frontal aberta': 'lat-pulldown',
  'Puxada frontal fechada': 'close-grip-lat-pulldown',
  'Puxada supinada': 'reverse-grip-lat-pulldown',
  'Barra fixa pronada': 'pull-up',
  'Barra fixa supinada': 'chin-ups',
  'Pulldown': 'straight-arm-pulldown',
  'Remada unilateral': 'single-arm-db-row',
  'Encolhimento com halteres': 'db-shrug',
  'Encolhimento com barra': 'shrug',
  'Remada alta': 'upright-row',
  'Face pull': 'face-pull',
  'Remada curvada': 'barbell-row',
  'Remada cavalinho': 't-bar-row',
  'Remada baixa': 'seated-cable-row',
  'Remada articulada': 'chest-supported-machine-row',
  'Crucifixo inverso': 'dumbbell-reverse-fly',
  'Extensão lombar': 'machine-back-extension',
  'Hiperextensão': 'back-extension',
  'Good morning': 'good-morning',
  'Desenvolvimento com barra': 'ohp',
  'Desenvolvimento com halteres': 'dumbbell-shoulder-press',
  'Desenvolvimento máquina': 'machine-shoulder-press',
  'Elevação frontal com halteres': 'dumbbell-front-raise',
  'Elevação frontal na polia': 'cable-front-raise',
  'Elevação lateral com halteres': 'lateral-raise',
  'Elevação lateral na polia': 'cable-lateral-raise',
  'Elevação lateral máquina': 'plate-loaded-lateral-raise',
  'Crucifixo inverso máquina': 'machine-reverse-fly',
  'Elevação posterior na polia': 'cable-reverse-fly',
  'Rosca direta com barra': 'barbell-curl',
  'Rosca direta W': 'ez-bar-curl',
  'Rosca simultânea': 'bicep-curl',
  'Rosca concentrada': 'concentration-curl',
  'Rosca Scott': 'preacher-curl',
  'Rosca na polia': 'cable-curl',
  'Rosca martelo': 'hammer-curl',
  'Rosca martelo cruzada': 'cross-body-hammer-curl',
  'Rosca inversa': 'reverse-curl',
  'Tríceps francês': 'dumbbell-tricep-extension',
  'Tríceps testa': 'skull-crusher',
  'Tríceps acima da cabeça na polia': 'cable-overhead-tricep-extension',
  'Tríceps unilateral acima da cabeça': 'single-arm-dumbbell-overhead-tricep-extension',
  'Tríceps coice': 'tricep-kickback',
  'Tríceps máquina': 'machine-triceps-extension',
  'Tríceps barra V': 'v-bar-tricep-pushdown',
  'Flexão de punho com barra': 'barbell-wrist-curl',
  'Flexão de punho com halteres': 'dumbbell-wrist-curl',
  'Extensão de punho com halteres': 'db-reverse-wrist-curl',
  'Cadeira extensora': 'leg-extension',
  'Agachamento': 'squat',
  'Leg press': 'leg-press',
  'Agachamento com calcanhares elevados': 'heel-elevated-squat',
  'Mesa flexora': 'leg-curl',
  'Cadeira flexora': 'seated-leg-curl',
  'Stiff com barra': 'stiff-leg-deadlift',
  'Stiff com halteres': 'dumbbell-romanian-deadlift',
  'Levantamento terra romeno': 'romanian-deadlift',
  'Nordic curl': 'nordic-hamstring-curl',
  'Elevação pélvica': 'glute-bridge',
  'Hip thrust': 'hip-thrust',
  'Agachamento profundo': 'deep-squat-hold',
  'Coice na polia': 'cable-kickback',
  'Afundo': 'lunge',
  'Abdução de quadril máquina': 'hip-abduction',
  'Abdução com elástico': 'banded-standing-hip-abduction',
  'Caminhada lateral com elástico': 'banded-lateral-walk',
  'Panturrilha em pé': 'standing-calf-raise',
  'Panturrilha no smith': 'smith-machine-calf-raise',
  'Panturrilha sentada': 'seated-calf-raise',
  'Panturrilha sentada máquina': 'seated-calf-raise',
  'Abdominal tradicional': 'crunches',
  'Abdominal máquina': 'machine-seated-crunch',
  'Abdominal infra': 'reverse-crunches',
  'Elevação de pernas': 'lying-leg-raise',
  'Abdominal na polia': 'cable-crunch',
  'Abdominal oblíquo': 'cross-body-crunch',
  'Russian twist': 'russian-twist',
  'Prancha lateral': 'side-plank',
  'Prancha frontal': 'plank',
  'Dead bug': 'dead-bug',
  'Bird dog': 'bird-dog',
  'Caminhada': 'walking',
  'Caminhada inclinada': 'incline-treadmill-walk',
  'Corrida leve': 'treadmill-running',
  'Corrida intervalada': 'treadmill-running',
  'Bicicleta ergométrica': 'stationary-bike',
  'Spinning': 'stationary-bike',
  'Bike intervalada': 'stationary-bike',
  'Escada ergométrica': 'stair-climber',
  'Elíptico': 'elliptical-trainer',
  'Remo ergométrico': 'rowing-machine',
  'Crossover polia alta': 'cable-fly',
  'Tríceps barra reta': 'tricep-pushdown',
};
const EM_SEGUNDOS = ['Prancha lateral', 'Prancha frontal', 'Vacuum abdominal'];
const doGrupo = (g) => Object.values(EXERCICIOS[g] || {}).flat();
/** Exercício por tempo: cardio em minutos, pranchas em segundos. O número usa o campo de repetições. */
const tempoDe = (nome) => doGrupo('Cardio').includes(nome) ? { u: 'min', rotulo: 'Minutos', padrao: { series: 1, reps: 20, carga: 0 } } : EM_SEGUNDOS.includes(nome) ? { u: 's', rotulo: 'Segundos', padrao: { series: 3, reps: 30, carga: 0 } } : null;
const previsto = (e) => { const t = tempoDe(e.nome); return (t?.u === 'min' && e.series === 1 ? '' : `${e.series} x `) + e.reps + (t ? ' ' + t.u : ''); };
const cargaPrevista = (e) => tempoDe(e.nome) && !e.carga ? '' : kg(e.carga);

/**
 * Reparte os exercícios do dia em grupos, na ordem salva. Primeiro segue o nome do treino ("Peito + Tríceps");
 * se não der, abre um grupo novo a cada mudança. O que não está no menu fica em "Outros", sem se perder.
 */
function separarGrupos(nome, exercicios) {
  const gs = nome.split(' + ');
  const dividir = (i, k) => {
    if (k === gs.length) return i === exercicios.length ? [] : null;
    for (let f = i + 1; f <= exercicios.length && doGrupo(gs[k]).includes(exercicios[f - 1].nome); f++) {
      const resto = dividir(f, k + 1); if (resto) return [{ grupo: gs[k], exercicios: exercicios.slice(i, f) }, ...resto];
    }
    return null;
  };
  const exato = exercicios.length ? dividir(0, 0) : null;
  if (exato) return exato;
  const blocos = [];
  exercicios.forEach((e) => {
    const u = blocos.at(-1);
    if (u && u.grupo !== 'Outros' && doGrupo(u.grupo).includes(e.nome)) return u.exercicios.push(e);
    const g = Object.keys(EXERCICIOS).find((x) => doGrupo(x).includes(e.nome)) || 'Outros';
    if (u?.grupo === g) u.exercicios.push(e); else blocos.push({ grupo: g, exercicios: [e] });
  });
  return blocos;
}
/** "Peito + Tríceps", sem repetir grupo e dentro do limite de 60 letras do servidor. */
function nomeDosGrupos(blocos) {
  const gs = [...new Set(blocos.map((b) => b.grupo))];
  let nome = gs.join(' + ');
  while (nome.length > 60) { gs.pop(); nome = gs.join(' + ') + ' e mais'; }
  return nome;
}
if (typeof module !== 'undefined') module.exports = { EXERCICIOS, ILUSTRACOES, doGrupo, separarGrupos, nomeDosGrupos, tempoDe };
