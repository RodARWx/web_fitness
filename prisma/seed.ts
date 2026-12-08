import { PrismaClient, MuscleGroup, AchievementCategory, TrainingGoal } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

function hashPin(pin: string): string {
  return createHash('sha256').update(`webfitness:${pin}`).digest('hex');
}

async function main() {
  console.log('Iniciando seed de base de datos...');

  // ==========================================
  // 1. USUARIOS (2 PERFILES DE PAREJA)
  // ==========================================
  const rod = await prisma.user.upsert({
    where: { slug: 'rod' },
    update: {
      name: 'Rodrigo',
      accentColor: '#dc2626',
      themePreset: 'crimson_black',
    },
    create: {
      name: 'Rodrigo',
      slug: 'rod',
      pinHash: hashPin('1234'),
      accentColor: '#dc2626', // Rojo con negro
      themePreset: 'crimson_black',
      trainingGoal: TrainingGoal.STRENGTH,
    },
  });

  const domenica = await prisma.user.upsert({
    where: { slug: 'domenica' },
    update: {
      name: 'Domenica',
      accentColor: '#f9a8d4',
      themePreset: 'pastel_pink',
    },
    create: {
      name: 'Domenica',
      slug: 'domenica',
      pinHash: hashPin('5678'),
      accentColor: '#f9a8d4', // Rosado pastel
      themePreset: 'pastel_pink',
      trainingGoal: TrainingGoal.HYPERTROPHY,
    },
  });

  // ==========================================
  // 2. CATÁLOGO DE EQUIPAMIENTO
  // ==========================================
  const equipmentData = [
    { slug: 'barbell', name: 'Barra Olímpica', category: 'FREE_WEIGHT' },
    { slug: 'squat-rack', name: 'Jaula / Rack de Sentadillas', category: 'BENCH_RACK' },
    { slug: 'flat-bench', name: 'Banco Plano', category: 'BENCH_RACK' },
    { slug: 'incline-bench', name: 'Banco Inclinado', category: 'BENCH_RACK' },
    { slug: 'dumbbells', name: 'Mancuernas', category: 'FREE_WEIGHT' },
    { slug: 'leg-press', name: 'Prensa 45°', category: 'MACHINE' },
    { slug: 'hip-thrust-machine', name: 'Máquina de Hip Thrust', category: 'MACHINE' },
    { slug: 'cable-tower', name: 'Torre de Poleas', category: 'CABLE' },
    { slug: 'lat-pulldown', name: 'Polea Alta / Jalón', category: 'CABLE' },
    { slug: 'seated-row-machine', name: 'Máquina de Remo Sentado', category: 'MACHINE' },
    { slug: 'leg-curl-machine', name: 'Máquina de Curl Femoral', category: 'MACHINE' },
    { slug: 'leg-extension-machine', name: 'Máquina de Extensión de Cuádriceps', category: 'MACHINE' },
  ];

  const equipmentMap: Record<string, string> = {};
  for (const eq of equipmentData) {
    const record = await prisma.equipment.upsert({
      where: { slug: eq.slug },
      update: { name: eq.name, category: eq.category },
      create: eq,
    });
    equipmentMap[eq.slug] = record.id;
  }

  // ==========================================
  // 3. GIMNASIOS Y SU INVENTARIO
  // ==========================================
  const gymPrincipal = await prisma.gym.upsert({
    where: { id: 'gym-principal' },
    update: { name: 'SmartFit Principal', address: 'Av. Central 450' },
    create: {
      id: 'gym-principal',
      name: 'SmartFit Principal',
      address: 'Av. Central 450',
      notes: 'Gimnasio comercial completo. Todas las máquinas disponibles.',
    },
  });

  const gymBarrio = await prisma.gym.upsert({
    where: { id: 'gym-barrio' },
    update: { name: 'Iron Gym Barrio', address: 'Calle Norte 120' },
    create: {
      id: 'gym-barrio',
      name: 'Iron Gym Barrio',
      address: 'Calle Norte 120',
      notes: 'Gimnasio de fierros clásico: pesos libres, poleas básicas y prensa en mantenimiento.',
    },
  });

  // Gym Principal tiene todo operativo
  for (const eqSlug of Object.keys(equipmentMap)) {
    await prisma.gymEquipment.upsert({
      where: {
        gymId_equipmentId: {
          gymId: gymPrincipal.id,
          equipmentId: equipmentMap[eqSlug],
        },
      },
      update: { isOperational: true },
      create: {
        gymId: gymPrincipal.id,
        equipmentId: equipmentMap[eqSlug],
        isOperational: true,
      },
    });
  }

  // Gym Barrio: pesos libres + poleas, pero prensa fuera de servicio y sin máquinas específicas
  const gymBarrioInventory: { slug: string; operational: boolean; notes?: string }[] = [
    { slug: 'barbell', operational: true },
    { slug: 'squat-rack', operational: true },
    { slug: 'flat-bench', operational: true },
    { slug: 'incline-bench', operational: true },
    { slug: 'dumbbells', operational: true },
    { slug: 'cable-tower', operational: true },
    { slug: 'lat-pulldown', operational: true },
    { slug: 'leg-press', operational: false, notes: 'En mantenimiento esta semana' },
  ];

  for (const item of gymBarrioInventory) {
    await prisma.gymEquipment.upsert({
      where: {
        gymId_equipmentId: {
          gymId: gymBarrio.id,
          equipmentId: equipmentMap[item.slug],
        },
      },
      update: { isOperational: item.operational, notes: item.notes ?? null },
      create: {
        gymId: gymBarrio.id,
        equipmentId: equipmentMap[item.slug],
        isOperational: item.operational,
        notes: item.notes ?? null,
      },
    });
  }

  // ==========================================
  // 4. CATÁLOGO DE EJERCICIOS (TIERS 1, 2 Y 3)
  // ==========================================
  const exercisesData = [
    // TIER 1 - Compuestos Pesados (Requieren aproximación)
    {
      slug: 'sentadilla-libre',
      name: 'Sentadilla Libre con Barra',
      muscleGroup: MuscleGroup.QUADS,
      antagonistGroup: MuscleGroup.HAMSTRINGS,
      tier: 1,
      requiresWarmup: true,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/BARBELL-SQUAT.gif',
      biomechanicsNotes: [
        'Presiona el suelo con los 3 puntos del pie (talón, base del dedo gordo y meñique).',
        'Inhala profundo hacia el abdomen (bracing 360°) antes de iniciar el descenso.',
        'Rodillas alineadas con la punta de los pies; evita colapsar hacia adentro al subir.',
      ],
      requiredEquipment: ['barbell', 'squat-rack'],
    },
    {
      slug: 'hip-thrust-barra',
      name: 'Hip Thrust con Barra',
      muscleGroup: MuscleGroup.GLUTES,
      antagonistGroup: MuscleGroup.QUADS,
      tier: 1,
      requiresWarmup: true,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Barbell-Hip-Thrust.gif',
      biomechanicsNotes: [
        'Apoya la base de los omóplatos en el borde del banco y mantén la barbilla pegada al pecho.',
        'Espinillas verticales en la parte alta del movimiento (90° en rodillas).',
        'Haz retroversión pélvica arriba apretando glúteos sin hiperextender la zona lumbar.',
      ],
      requiredEquipment: ['barbell', 'flat-bench'],
    },
    {
      slug: 'press-banca-barra',
      name: 'Press Banca Plano con Barra',
      muscleGroup: MuscleGroup.CHEST,
      antagonistGroup: MuscleGroup.BACK,
      tier: 1,
      requiresWarmup: true,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Barbell-Bench-Press.gif',
      biomechanicsNotes: [
        'Retrae y deprime las escápulas contra el banco manteniendo un arco torácico natural.',
        'Codos a ~45° respecto al torso (nunca a 90° abiertos) al bajar hacia el esternón bajo.',
        'Pies firmes en el suelo haciendo leg drive constante.',
      ],
      requiredEquipment: ['barbell', 'flat-bench'],
    },
    {
      slug: 'peso-muerto-rumano',
      name: 'Peso Muerto Rumano con Barra',
      muscleGroup: MuscleGroup.HAMSTRINGS,
      antagonistGroup: MuscleGroup.QUADS,
      tier: 1,
      requiresWarmup: true,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Barbell-Romanian-Deadlift.gif',
      biomechanicsNotes: [
        'Empuja la cadera hacia atrás como si cerraras una puerta con el glúteo, barra pegada a los muslos.',
        'Mantén una semiflexión fija de rodillas y columna neutra durante todo el recorrido.',
        'Detén la bajada cuando la cadera deje de retroceder para no redondear la espalda baja.',
      ],
      requiredEquipment: ['barbell'],
    },

    // TIER 2 - Multiarticulares Secundarios
    {
      slug: 'prensa-45',
      name: 'Prensa de Piernas 45°',
      muscleGroup: MuscleGroup.QUADS,
      antagonistGroup: MuscleGroup.HAMSTRINGS,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2015/11/Leg-Press.gif',
      biomechanicsNotes: [
        'Coloca los pies en la mitad inferior de la plataforma para enfatizar cuádriceps.',
        'Baja controlado hasta el máximo rango sin que el sacro se despegue del respaldo.',
        'No bloquees por completo las rodillas al extender.',
      ],
      requiredEquipment: ['leg-press'],
    },
    {
      slug: 'sentadilla-bulgara',
      name: 'Sentadilla Búlgara con Mancuernas',
      muscleGroup: MuscleGroup.QUADS,
      antagonistGroup: MuscleGroup.HAMSTRINGS,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/05/Dumbbell-Bulgarian-Split-Squat.gif',
      biomechanicsNotes: [
        'Inclina ligeramente el torso hacia adelante si buscas más glúteo, o más vertical para cuádriceps.',
        'El 85% del peso debe recaer en la pierna delantera; el pie trasero solo estabiliza.',
        'Baja la rodilla trasera hacia el suelo manteniendo la cadera cuadrada.',
      ],
      requiredEquipment: ['dumbbells', 'flat-bench'],
    },
    {
      slug: 'hip-thrust-maquina',
      name: 'Hip Thrust en Máquina',
      muscleGroup: MuscleGroup.GLUTES,
      antagonistGroup: MuscleGroup.QUADS,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Barbell-Hip-Thrust.gif',
      biomechanicsNotes: [
        'Ajusta el cinturón sobre el pliegue de la cadera, nunca sobre el abdomen.',
        'Mantén la mirada al frente y costillas abajo para aislar la extensión de cadera.',
        'Haz una pausa de 1 segundo en máxima contracción arriba.',
      ],
      requiredEquipment: ['hip-thrust-machine'],
    },
    {
      slug: 'press-inclinado-mancuernas',
      name: 'Press Inclinado con Mancuernas',
      muscleGroup: MuscleGroup.CHEST,
      antagonistGroup: MuscleGroup.BACK,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Incline-Dumbbell-Press.gif',
      biomechanicsNotes: [
        'Ajusta el banco a 30° (evita 45° o más para no sobrecargar el deltoides anterior).',
        'Alinea las muñecas sobre los codos durante todo el empuje.',
        'Controla el descenso 2-3 segundos buscando estiramiento en el pectoral superior.',
      ],
      requiredEquipment: ['dumbbells', 'incline-bench'],
    },
    {
      slug: 'jalon-al-pecho',
      name: 'Jalón al Pecho en Polea',
      muscleGroup: MuscleGroup.BACK,
      antagonistGroup: MuscleGroup.CHEST,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Lat-Pulldown.gif',
      biomechanicsNotes: [
        'Inicia el movimiento deprimiendo los hombros antes de flexionar los codos.',
        'Dirige los codos hacia abajo y ligeramente adelante, llevando la barra a la parte alta del pecho.',
        'Evita balancear el torso hacia atrás en exceso.',
      ],
      requiredEquipment: ['lat-pulldown'],
    },
    {
      slug: 'remo-maquina',
      name: 'Remo Sentado en Máquina',
      muscleGroup: MuscleGroup.BACK,
      antagonistGroup: MuscleGroup.CHEST,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Seated-Cable-Row.gif',
      biomechanicsNotes: [
        'Pecho apoyado firme en el pad; deja que las escápulas se abran al estirar hacia adelante.',
        'Tira llevando los codos pegados al costado hacia la cadera, sin encoger trapecios.',
        'Sostén 1 segundo atrás apretando la espalda media.',
      ],
      requiredEquipment: ['seated-row-machine'],
    },
    {
      slug: 'remo-mancuerna',
      name: 'Remo Unilateral con Mancuerna',
      muscleGroup: MuscleGroup.BACK,
      antagonistGroup: MuscleGroup.CHEST,
      tier: 2,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Row.gif',
      biomechanicsNotes: [
        'Apoya mano y rodilla en el banco manteniendo la espalda paralela al suelo y neutra.',
        'Lleva la mancuerna en arco hacia tu cadera ("guardar en el bolsillo"), no hacia el hombro.',
        'Evita rotar el torso para ayudarte con inercia.',
      ],
      requiredEquipment: ['dumbbells', 'flat-bench'],
    },

    // TIER 3 - Aislamiento / Accesorios (Ideales para biseries antagónicas)
    {
      slug: 'curl-biceps-mancuernas',
      name: 'Curl de Bíceps con Mancuernas',
      muscleGroup: MuscleGroup.BICEPS,
      antagonistGroup: MuscleGroup.TRICEPS,
      tier: 3,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Curl.gif',
      biomechanicsNotes: [
        'Mantén los codos fijos a los costados sin adelantarlos al subir.',
        'Supina la muñeca completamente mientras flexionas.',
        'Controla la fase excéntrica hasta estirar casi por completo el brazo.',
      ],
      requiredEquipment: ['dumbbells'],
    },
    {
      slug: 'extension-triceps-polea',
      name: 'Extensión de Tríceps en Polea',
      muscleGroup: MuscleGroup.TRICEPS,
      antagonistGroup: MuscleGroup.BICEPS,
      tier: 3,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Pushdown.gif',
      biomechanicsNotes: [
        'Pega los codos a tus costillas e inclina levemente el torso para alinear la línea de fuerza.',
        'Extiende por completo el codo apretando el tríceps abajo.',
        'Solo se mueve el antebrazo; el hombro permanece inmóvil.',
      ],
      requiredEquipment: ['cable-tower'],
    },
    {
      slug: 'elevaciones-laterales',
      name: 'Elevaciones Laterales con Mancuernas',
      muscleGroup: MuscleGroup.SHOULDERS,
      antagonistGroup: MuscleGroup.BACK,
      tier: 3,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Lateral-Raise.gif',
      biomechanicsNotes: [
        'Eleva los brazos en el plano escapular (~30° hacia adelante), no totalmente a los lados.',
        'Piensa en empujar las mancuernas hacia las paredes laterales, no hacia arriba.',
        'Evita encoger los trapecios; detente a la altura de los hombros.',
      ],
      requiredEquipment: ['dumbbells'],
    },
    {
      slug: 'curl-femoral-maquina',
      name: 'Curl Femoral en Máquina',
      muscleGroup: MuscleGroup.HAMSTRINGS,
      antagonistGroup: MuscleGroup.QUADS,
      tier: 3,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Seated-Leg-Curl.gif',
      biomechanicsNotes: [
        'Alinea el eje de la máquina exactamente con la articulación de tu rodilla.',
        'Mantén la cadera pegada al asiento/respaldo durante toda la flexión.',
        'Controla el retorno sin que las placas choquen.',
      ],
      requiredEquipment: ['leg-curl-machine'],
    },
    {
      slug: 'extension-cuadriceps',
      name: 'Extensión de Cuádriceps en Máquina',
      muscleGroup: MuscleGroup.QUADS,
      antagonistGroup: MuscleGroup.HAMSTRINGS,
      tier: 3,
      requiresWarmup: false,
      mediaUrl: 'https://fitnessprogramer.com/wp-content/uploads/2021/02/LEG-EXTENSION.gif',
      biomechanicsNotes: [
        'Ajusta el rodillo justo encima del empeine y agarra con fuerza las manijas laterales.',
        'Extiende de forma explosiva pero controlada y sostén 1 segundo arriba.',
        'Desciende en 2-3 segundos evitando rebotes.',
      ],
      requiredEquipment: ['leg-extension-machine'],
    },
  ];

  const exerciseMap: Record<string, string> = {};
  for (const ex of exercisesData) {
    const { requiredEquipment, ...exFields } = ex;
    const record = await prisma.exercise.upsert({
      where: { slug: ex.slug },
      update: exFields,
      create: exFields,
    });
    exerciseMap[ex.slug] = record.id;

    for (const eqSlug of requiredEquipment) {
      await prisma.exerciseEquipment.upsert({
        where: {
          exerciseId_equipmentId: {
            exerciseId: record.id,
            equipmentId: equipmentMap[eqSlug],
          },
        },
        update: {},
        create: {
          exerciseId: record.id,
          equipmentId: equipmentMap[eqSlug],
        },
      });
    }
  }

  // ==========================================
  // 5. REGLAS DE SUSTITUCIÓN POR PRIORIDAD
  // ==========================================
  const substitutions: { source: string; substitute: string; priority: number }[] = [
    { source: 'prensa-45', substitute: 'sentadilla-bulgara', priority: 1 },
    { source: 'prensa-45', substitute: 'sentadilla-libre', priority: 2 },
    { source: 'hip-thrust-maquina', substitute: 'hip-thrust-barra', priority: 1 },
    { source: 'hip-thrust-barra', substitute: 'hip-thrust-maquina', priority: 1 },
    { source: 'remo-maquina', substitute: 'remo-mancuerna', priority: 1 },
    { source: 'press-banca-barra', substitute: 'press-inclinado-mancuernas', priority: 1 },
    { source: 'curl-femoral-maquina', substitute: 'peso-muerto-rumano', priority: 1 },
    { source: 'extension-cuadriceps', substitute: 'sentadilla-bulgara', priority: 1 },
  ];

  for (const sub of substitutions) {
    await prisma.exerciseSubstitution.upsert({
      where: {
        sourceExerciseId_substituteExerciseId: {
          sourceExerciseId: exerciseMap[sub.source],
          substituteExerciseId: exerciseMap[sub.substitute],
        },
      },
      update: { priority: sub.priority },
      create: {
        sourceExerciseId: exerciseMap[sub.source],
        substituteExerciseId: exerciseMap[sub.substitute],
        priority: sub.priority,
      },
    });
  }

  // ==========================================
  // 6. RUTINAS BASE FIJAS PARA AMBOS PERFILES
  // ==========================================
  const createRoutineIfMissing = async (
    id: string,
    userId: string,
    name: string,
    description: string,
    dayOrder: number,
    items: {
      slug: string;
      orderIndex: number;
      targetSets: number;
      targetRepsMin: number;
      targetRepsMax: number;
      restSeconds: number;
    }[]
  ) => {
    const routine = await prisma.routine.upsert({
      where: { id },
      update: { name, description, dayOrder },
      create: { id, userId, name, description, dayOrder, isActive: true },
    });

    // Limpiar y recrear ejercicios de rutina para mantener idempotencia en seed
    await prisma.routineExercise.deleteMany({ where: { routineId: routine.id } });
    for (const item of items) {
      await prisma.routineExercise.create({
        data: {
          routineId: routine.id,
          exerciseId: exerciseMap[item.slug],
          orderIndex: item.orderIndex,
          targetSets: item.targetSets,
          targetRepsMin: item.targetRepsMin,
          targetRepsMax: item.targetRepsMax,
          restSeconds: item.restSeconds,
        },
      });
    }
  };

  // Rutinas de Rod
  await createRoutineIfMissing(
    'routine-rod-torso',
    rod.id,
    'Torso Fuerza & Accesorios',
    'Enfoque en empuje horizontal, tracción y biserie de brazos.',
    1,
    [
      { slug: 'press-banca-barra', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, restSeconds: 180 },
      { slug: 'jalon-al-pecho', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'remo-maquina', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'elevaciones-laterales', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 75 },
      { slug: 'curl-biceps-mancuernas', orderIndex: 5, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 60 },
      { slug: 'extension-triceps-polea', orderIndex: 6, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 60 },
    ]
  );

  await createRoutineIfMissing(
    'routine-rod-pierna',
    rod.id,
    'Pierna Completa',
    'Sentadilla pesada + prensa y cadena posterior.',
    2,
    [
      { slug: 'sentadilla-libre', orderIndex: 1, targetSets: 4, targetRepsMin: 5, targetRepsMax: 8, restSeconds: 180 },
      { slug: 'peso-muerto-rumano', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 150 },
      { slug: 'prensa-45', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'curl-femoral-maquina', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 75 },
      { slug: 'extension-cuadriceps', orderIndex: 5, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 75 },
    ]
  );

  // Rutinas de Domenica
  await createRoutineIfMissing(
    'routine-domenica-gluteo-pierna',
    domenica.id,
    'Glúteo & Pierna (Foco Hip Thrust)',
    'Prioridad en Hip Thrust seguro y accesorios de pierna.',
    1,
    [
      { slug: 'hip-thrust-barra', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 150 },
      { slug: 'peso-muerto-rumano', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 150 },
      { slug: 'prensa-45', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'curl-femoral-maquina', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 75 },
      { slug: 'extension-cuadriceps', orderIndex: 5, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 75 },
    ]
  );

  await createRoutineIfMissing(
    'routine-domenica-torso',
    domenica.id,
    'Torso & Postura',
    'Espalda, pecho inclinado y hombros con brazos.',
    2,
    [
      { slug: 'press-inclinado-mancuernas', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'jalon-al-pecho', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'remo-maquina', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 120 },
      { slug: 'elevaciones-laterales', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 75 },
      { slug: 'curl-biceps-mancuernas', orderIndex: 5, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 60 },
      { slug: 'extension-triceps-polea', orderIndex: 6, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 60 },
    ]
  );

  // ==========================================
  // 7. BASELINES HISTÓRICOS (INCLUYE SUSTITUTOS)
  // ==========================================
  const rodBaselines: Record<string, { e1rm: number; w: number; r: number }> = {
    'sentadilla-libre': { e1rm: 120, w: 100, r: 6 },
    'hip-thrust-barra': { e1rm: 140, w: 115, r: 8 },
    'press-banca-barra': { e1rm: 95, w: 80, r: 6 },
    'peso-muerto-rumano': { e1rm: 125, w: 100, r: 8 },
    'prensa-45': { e1rm: 220, w: 170, r: 10 },
    'sentadilla-bulgara': { e1rm: 52, w: 40, r: 10 }, // Peso total mancuernas
    'jalon-al-pecho': { e1rm: 80, w: 62.5, r: 10 },
    'remo-maquina': { e1rm: 85, w: 65, r: 10 },
    'remo-mancuerna': { e1rm: 42, w: 32, r: 10 },
    'press-inclinado-mancuernas': { e1rm: 72, w: 56, r: 8 },
    'curl-biceps-mancuernas': { e1rm: 36, w: 28, r: 10 },
    'extension-triceps-polea': { e1rm: 45, w: 35, r: 10 },
    'elevaciones-laterales': { e1rm: 26, w: 20, r: 12 },
    'curl-femoral-maquina': { e1rm: 70, w: 52.5, r: 12 },
    'extension-cuadriceps': { e1rm: 85, w: 62.5, r: 12 },
  };

  const domenicaBaselines: Record<string, { e1rm: number; w: number; r: number }> = {
    'hip-thrust-barra': { e1rm: 110, w: 85, r: 10 },
    'hip-thrust-maquina': { e1rm: 115, w: 90, r: 10 },
    'peso-muerto-rumano': { e1rm: 75, w: 60, r: 8 },
    'sentadilla-libre': { e1rm: 65, w: 52.5, r: 8 },
    'prensa-45': { e1rm: 140, w: 105, r: 10 },
    'sentadilla-bulgara': { e1rm: 32, w: 24, r: 10 },
    'press-inclinado-mancuernas': { e1rm: 32, w: 24, r: 10 },
    'jalon-al-pecho': { e1rm: 48, w: 37.5, r: 10 },
    'remo-maquina': { e1rm: 45, w: 35, r: 10 },
    'remo-mancuerna': { e1rm: 22, w: 16, r: 12 },
    'elevaciones-laterales': { e1rm: 14, w: 10, r: 12 },
    'curl-biceps-mancuernas': { e1rm: 18, w: 14, r: 12 },
    'extension-triceps-polea': { e1rm: 25, w: 17.5, r: 12 },
    'curl-femoral-maquina': { e1rm: 45, w: 32.5, r: 12 },
    'extension-cuadriceps': { e1rm: 50, w: 37.5, r: 12 },
  };

  const seedBaselines = async (
    userId: string,
    data: Record<string, { e1rm: number; w: number; r: number }>
  ) => {
    for (const [slug, val] of Object.entries(data)) {
      const exerciseId = exerciseMap[slug];
      if (!exerciseId) continue;
      await prisma.userExerciseBaseline.upsert({
        where: { userId_exerciseId: { userId, exerciseId } },
        update: {
          estimated1rm: val.e1rm,
          bestCalculated1rm: val.e1rm,
          lastWeight: val.w,
          lastReps: val.r,
        },
        create: {
          userId,
          exerciseId,
          estimated1rm: val.e1rm,
          bestCalculated1rm: val.e1rm,
          lastWeight: val.w,
          lastReps: val.r,
        },
      });
    }
  };

  await seedBaselines(rod.id, rodBaselines);
  await seedBaselines(domenica.id, domenicaBaselines);

  // ==========================================
  // 8. LOGROS INICIALES (ACHIEVEMENTS)
  // ==========================================
  const achievementsData = [
    {
      code: 'FIRST_WORKOUT',
      name: 'Primer Día',
      description: 'Completa tu primera sesión registrada en la app.',
      icon: '🏋️',
      category: AchievementCategory.INDIVIDUAL_STREAK,
      threshold: 1,
    },
    {
      code: 'STREAK_3',
      name: 'Constancia de Hierro',
      description: 'Completa 3 sesiones consecutivas según tu plan.',
      icon: '🔥',
      category: AchievementCategory.INDIVIDUAL_STREAK,
      threshold: 3,
    },
    {
      code: 'STREAK_7',
      name: 'Semana Imparable',
      description: 'Acumula 7 sesiones completadas sin fallar.',
      icon: '⚡',
      category: AchievementCategory.INDIVIDUAL_STREAK,
      threshold: 7,
    },
    {
      code: 'WARMUP_MASTER_5',
      name: 'Biomecánica Segura',
      description: 'Cumple con el 100% de las series de aproximación en 5 sesiones.',
      icon: '🛡️',
      category: AchievementCategory.WARMUP_DISCIPLINE,
      threshold: 5,
    },
    {
      code: 'FIRST_PR',
      name: 'Rompiendo Límites',
      description: 'Supera tu récord histórico (1RM estimado) en cualquier ejercicio.',
      icon: '🏆',
      category: AchievementCategory.PERFORMANCE_PR,
      threshold: 1,
    },
    {
      code: 'PR_HUNTER_5',
      name: 'Sobrecarga Maestra',
      description: 'Consigue 5 Récords Personales acumulados.',
      icon: '💎',
      category: AchievementCategory.PERFORMANCE_PR,
      threshold: 5,
    },
    {
      code: 'COUPLE_SYNC_3',
      name: 'Dúo Dinámico',
      description: 'Ambos completan al menos 3 entrenamientos en la misma semana.',
      icon: '🤝',
      category: AchievementCategory.COUPLE_STREAK,
      threshold: 3,
    },
  ];

  for (const ach of achievementsData) {
    await prisma.achievement.upsert({
      where: { code: ach.code },
      update: ach,
      create: ach,
    });
  }

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
