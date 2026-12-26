// The Kids Yoga waiver: single source of truth for the /kidsyoga/waiver page
// (src/pages/kidsyoga/waiver.astro) and its share card
// (scripts/render-kidsyoga-waiver-og.mjs).
//
// Waiver text: LSP's participant waiver, word for word, in English and
// Spanish (the same text as /waiver), plus the two paragraphs for parents
// marked below, approved by Fez on Dec 26 2026. This is legal text: do not
// edit it without LSP's OK.

export const pagePath = "kidsyoga/waiver";
export const contactEmail = "collab@latinasweatproject.com";

// Public Turnstile site key (same widget as /inventory). The secret lives in
// the Supabase function secrets.
export const turnstileSiteKey = "0x4AAAAAADutFUNMPF2iACCA";

export const maxChildren = 8;

export const waiverTitle = "LSP Participant Waiver and Release of Liability";
export const waiverText = [
  "By signing below, I acknowledge that I am voluntarily participating in yoga, wellness, movement, fitness, meditation, breathwork, and related programming offered by The Latina Sweat Cares dba The Latina Sweat Project, its instructors, volunteers, employees, contractors, partner sites, shelters, schools, and community organizations.",
  "I understand that participation in these activities involves inherent physical risks, including but not limited to muscle strain, sprains, falls, aggravation of pre-existing conditions, dizziness, emotional discomfort, and other bodily injury. I acknowledge that I am solely responsible for determining whether I am physically and medically able to participate.",
  "I agree to participate at my own risk and voluntarily assume all known and unknown risks associated with participation, including risks that may arise from the condition of the premises, equipment used, travel to and from the activity, or my own physical limitations.",
  "In consideration for being permitted to participate, I hereby release, waive, and discharge The Latina Sweat Cares dba The Latina Sweat Project, its officers, directors, instructors, volunteers, employees, contractors, agents, partner organizations, host facilities, schools, shelters, successors, and assigns from any and all claims, liabilities, demands, causes of action, damages, costs, or expenses arising out of or related to any injury, illness, loss, or damage that may occur as a result of my participation, except to the extent caused by willful misconduct or gross negligence as prohibited by applicable law.",
  "I understand that The Latina Sweat Cares dba The Latina Sweat Project is not responsible for lost, stolen, or damaged personal property brought to any class or event.",
  // Kids Yoga: the two added paragraphs.
  "I am the parent or legal guardian of the child or children named below. I am signing for them and for myself, and every part of this waiver applies to their participation in Kids Yoga.",
  "I understand that caregivers must stay at the studio during class: in the room if my child needs support, or in the waiting room if my child can manage the class independently.",
  // End of the added paragraphs.
  "I certify that I have read and fully understand this waiver, that I am signing it voluntarily, and that I am waiving certain legal rights by doing so.",
];

export const waiverTitleEs = "Exención de responsabilidad y liberación de reclamos de LSP";
export const waiverTextEs = [
  "Al firmar a continuación, reconozco que estoy participando voluntariamente en clases y programas de yoga, bienestar, movimiento, ejercicio físico, meditación, respiración y actividades relacionadas ofrecidas por The Latina Sweat Cares dba The Latina Sweat Project, sus instructoras(es), voluntarias(os), empleadas(os), contratistas, organizaciones asociadas, refugios, escuelas y otros espacios comunitarios.",
  "Entiendo que la participación en estas actividades implica riesgos físicos inherentes, incluyendo, entre otros, tensión muscular, esguinces, caídas, agravamiento de condiciones médicas preexistentes, mareos, incomodidad emocional y otras lesiones corporales. Reconozco que soy la única persona responsable de determinar si me encuentro física y médicamente apta(o) para participar.",
  "Acepto participar bajo mi propio riesgo y asumo voluntariamente todos los riesgos conocidos y desconocidos asociados con mi participación, incluyendo los riesgos que puedan surgir por las condiciones del lugar, el uso del equipo, el traslado hacia y desde la actividad, o mis propias limitaciones físicas.",
  "En consideración por permitirme participar, por la presente libero, exonero y deslindo de toda responsabilidad a The Latina Sweat Cares dba The Latina Sweat Project, así como a sus oficiales, directores, instructoras(es), voluntarias(os), empleadas(os), contratistas, agentes, organizaciones asociadas, instalaciones anfitrionas, escuelas, refugios, sucesores y cesionarios, de cualquier y todo reclamo, responsabilidad, demanda, causa de acción, daño, costo o gasto que surja de o esté relacionado con cualquier lesión, enfermedad, pérdida o daño que pueda ocurrir como resultado de mi participación, excepto en la medida en que sea causado por conducta dolosa o negligencia grave según lo permitido por la ley aplicable.",
  "Entiendo que The Latina Sweat Cares dba The Latina Sweat Project no es responsable por pertenencias personales perdidas, robadas o dañadas que lleve conmigo a cualquier clase o evento.",
  // Kids Yoga: the two added paragraphs.
  "Soy madre, padre, tutora o tutor legal de las niñas y los niños nombrados abajo. Firmo en su nombre y en el mío, y cada parte de esta exención aplica a su participación en Kids Yoga.",
  "Entiendo que las personas cuidadoras deben permanecer en el estudio durante la clase: dentro del salón si mi hija o hijo necesita apoyo, o en la sala de espera si puede participar en la clase de manera independiente.",
  // End of the added paragraphs.
  "Certifico que he leído y entiendo completamente esta exención, que la firmo voluntariamente y que al hacerlo estoy renunciando a ciertos derechos legales.",
];

// These words are what the Google Form stores. They must match
// supabase/functions/kids-yoga-waiver/validate.ts (its test checks).
export const photoOptions = [
  { value: "yes", label: "Yes, LSP may take and share photos and video of my child" },
  { value: "no", label: "No, please do not photograph or film my child" },
];
export const agreementText =
  "I have read and agree to the LSP Participant Waiver and Release of Liability, and I understand I am waiving certain legal rights.";
