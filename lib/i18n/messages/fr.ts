// Dictionnaire français : langue par défaut et référence de toutes les autres langues.
// Chaque autre dictionnaire reprend exactement ces clés (voir lib/i18n/README.md).
//
// Paramètres : {name} est remplacé par i18n.format(texte, { name }).
// Pluriels : { one, other } (et zero facultatif), choisis par i18n.plural(formes, nombre) ;
// {count} y reçoit le nombre formaté.

import { NO_TRIGGER_LABEL, SEIZURE_TRIGGER_LABELS, SEIZURE_TYPE_LABELS } from "@/features/calendar/options";
import { REMINDER_LABELS } from "@/features/appointments/options";
import { DOSE_UNIT_LABELS, FREQUENCY_LABELS, REMINDER_OFFSET_LABELS } from "@/features/medications/options";
import { DEFAULT_DO_LIST, DEFAULT_DONT_LIST } from "@/features/emergency/types";

export const fr = {
  site: {
    name: "Calendrier Épilepsie",
    description:
      "Calendrier personnel pour noter ses crises d'épilepsie, suivre leur évolution et préparer ses rendez-vous médicaux, avec des ressources pour la France, la Belgique et la Suisse.",
  },

  // Logo et nom affichés dans la barre de navigation
  brand: {
    name: "Épilepsie",
    tagline: "Mon suivi, en toute sérénité",
    homeLabel: "Épilepsie : retour à l'accueil",
  },

  common: {
    loading: "Chargement…",
    close: "Fermer",
    cancel: "Annuler",
    save: "Enregistrer",
    saving: "Enregistrement…",
    delete: "Supprimer",
    deleting: "Suppression…",
    edit: "Modifier",
    add: "Ajouter",
    back: "Retour",
    yes: "Oui",
    no: "Non",
    optional: "facultatif",
    none: "Aucun",
    unknownError: "Une erreur est survenue. Réessaie.",
  },

  nav: {
    home: "Accueil",
    myCalendar: "Mon calendrier",
    appointments: "Rendez-vous",
    myMedications: "Mes traitements",
    stats: "Statistiques",
    articles: "Articles",
    associations: "Associations",
    directory: "Annuaire",
    treatments: "Traitements",
    about: "À propos",
    contact: "Contact",
    signIn: "Connexion",
    signUp: "S'inscrire",
    signOut: "Déconnexion",
    emergency: "Urgence",
    mainLabel: "Navigation principale",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    // Menu des petits écrans
    mobileLabel: "Menu du site",
  },

  userMenu: {
    label: "Menu de mon compte",
    avatarAlt: "Utilisateur connecté",
    seizureCalendar: "Calendrier des crises",
    appointments: "Rendez-vous médicaux",
    medications: "Mes traitements",
    stats: "Statistiques",
    emergency: "Fiche d'urgence",
    articles: "Articles et informations",
    account: "Gestion du compte",
  },

  footer: {
    privateData: "Données privées, jamais vendues",
    openSource: "Projet open source",
    disclaimer: "Outil de suivi : ne remplace pas un avis médical.",
    linksLabel: "Informations sur le site",
    about: "À propos",
    contact: "Contact",
    legal: "Mentions légales",
    privacy: "Confidentialité",
  },

  language: {
    label: "Langue",
    // Explication affichée dans la gestion du compte
    accountHelp:
      "Langue de l'interface, des dates et des emails. Ton choix est enregistré dans ton compte et retrouvé à chaque connexion.",
    saved: "Langue enregistrée.",
    changing: "Changement de langue…",
    // Bouton compact de la barre de navigation (code de la langue affiché, « FR »)
    current: "Langue : {language}",
  },

  theme: {
    label: "Thème",
    // Bouton à bascule (aria-pressed) : libellé fixe, l'état est annoncé « enfoncé » ou non
    dark: "Thème sombre",
    // Explication affichée dans la gestion du compte
    accountHelp:
      "Thème clair par défaut. Ton choix s'applique tout de suite et est mémorisé sur cet appareil, même après une déconnexion.",
  },

  emails: {
    resetPassword: {
      subject: "Réinitialisation de ton mot de passe",
      text: "Bonjour {name},\n\nClique sur ce lien pour choisir un nouveau mot de passe (valable 1 heure) :\n{url}\n\nSi tu n'es pas à l'origine de cette demande, ignore cet email.",
    },
    verifyEmail: {
      subject: "Confirme ton adresse email",
      text: "Bonjour {name},\n\nClique sur ce lien pour confirmer ton adresse email :\n{url}",
    },
  },

  home: {
    badge: "Gratuit · Open source · Pour les épileptiques francophones",
    badgeShort: "Gratuit · Open source · Francophone",
    // Titre en deux parties : la seconde est mise en couleur
    titleLead: "Suis tes crises,",
    titleHighlight: "simplement",
    intro:
      "Note tes crises dans un calendrier pour mieux comprendre ton quotidien et en parler à ton médecin. Traitements, rendez-vous et fiche d'urgence, tout au même endroit.",
    openCalendar: "Accéder à mon calendrier",
    startCalendar: "Commencer mon calendrier",
    haveAccount: "J'ai un compte",
    signupNote: "Inscription en 1 minute. Tes données restent privées et ne sont jamais vendues.",
    demoLabel: "Exemple de calendrier",
    featuresTitle: "Avec ton compte, tout ton suivi au même endroit",
    featuresIntro: "Quatre outils pensés pour le quotidien et pour tes rendez-vous chez le neurologue.",
    privateBadge: "Visible par toi seul",
    features: {
      calendar: {
        title: "Calendrier des crises",
        text: "Note une crise en quelques secondes : type, durée, déclencheurs possibles.",
      },
      treatments: {
        title: "Traitements et rendez-vous",
        text: "Garde la liste de tes médicaments et de tes prochaines consultations.",
      },
      stats: {
        title: "Statistiques et PDF",
        text: "Visualise l'évolution et exporte un résumé à montrer à ton médecin.",
      },
      emergency: {
        title: "Fiche d'urgence",
        text: "Tes infos essentielles, à imprimer et à garder sur toi pour les témoins.",
      },
    },
    resourcesTitle: "S'informer, sans créer de compte",
    resourcesIntro: "Des ressources ouvertes à tous, patients comme proches.",
    resources: {
      articles: { title: "Articles", text: "Actualités et explications" },
      associations: { title: "Associations", text: "Être accompagné, ne pas rester seul" },
      directory: { title: "Annuaire", text: "Trouver un spécialiste" },
      community: { title: "Statistiques de la communauté", text: "Données anonymisées" },
    },
    emergencyTitle: "Témoin d'une crise ? Les bons gestes",
    // {samu} et {eu} reçoivent les numéros 15 et 112, mis en gras
    emergencyText:
      "Reste calme et reste près de la personne. Appelle le {samu} (ou le {eu}) si la crise dure plus de 5 minutes, se répète ou si la personne est blessée.",
    call15: "Appeler le 15",
    call112: "Appeler le 112",
    emergencyStepsLabel: "Les bons gestes, dans l'ordre",
    emergencySteps: [
      "Note l'heure de début de la crise.",
      "Protège sa tête et éloigne ce qui peut la blesser.",
      "Ne mets rien dans sa bouche, ne la retiens pas.",
      "Après la crise, mets-la en position latérale de sécurité.",
    ],
    emergencyLink: "Voir la fiche complète des gestes",
  },

  auth: {
    signInTitle: "Se connecter",
    signUpTitle: "Créer un compte",
    methodLegend: "Comment veux-tu t'inscrire ?",
    withUsername: "Avec un identifiant",
    withEmail: "Avec un email",
    identifierOrEmail: "Identifiant ou email",
    username: "Identifiant",
    usernameHelp:
      "{min} à {max} caractères : lettres sans accent, chiffres, « . », « - » ou « _ ». Les majuscules ne comptent pas.",
    checkingUsername: "Vérification de l'identifiant…",
    usernameAvailable: "Identifiant disponible.",
    firstName: "Prénom",
    email: "Email",
    passwordLabel: "Mot de passe (8 caractères minimum)",
    warning: "Attention :",
    noEmailWarning:
      "sans email, tu ne pourras pas récupérer ton compte si tu oublies ton mot de passe. Note-le dans un endroit sûr.",
    forgotPassword: "Mot de passe oublié ?",
    consentBefore:
      "En créant un compte, vous acceptez que vos données, y compris de santé, soient traitées comme décrit dans la",
    consentLink: "politique de confidentialité",
    consentAfter: ".",
    accountCreated: "Compte créé. Vérifie ta boîte mail et clique sur le lien pour l'activer.",
    emailNotConfirmed:
      "Ton adresse email n'est pas encore confirmée. Un nouveau lien vient de t'être envoyé.",
    pleaseWait: "Patiente…",
    signUpButton: "S'inscrire",
    signInButton: "Se connecter",
    haveAccount: "Déjà un compte ?",
    noAccount: "Pas encore de compte ?",
    signUpLink: "inscription",
    forgotTitle: "Mot de passe oublié",
    resetLinkSent:
      "Si un compte existe avec cette adresse, un lien de réinitialisation vient d'être envoyé.",
    sending: "Envoi…",
    sendLink: "Envoyer le lien",
    resetLinkInvalid: "Ce lien est invalide ou expiré. Refais une demande.",
    passwordChanged: "Mot de passe modifié.",
    newPasswordTitle: "Nouveau mot de passe",
    invalidLink: "Lien invalide ou expiré",
    requestNewLink: "Demander un nouveau lien",
    devLogin: "🛠 Connexion de développement",
    devLoginPending: "Connexion…",
    devLoginFailed: "La connexion de développement a échoué. Regarde le terminal de « npm run dev ».",
  },

  account: {
    title: "Gestion du compte",
    infoTitle: "Informations du compte",
    username: "Identifiant",
    emailAddress: "Adresse e-mail",
    noEmail:
      "Aucune : compte créé avec un identifiant. Sans email, le mot de passe ne peut pas être réinitialisé.",
    displayName: "Nom affiché",
    createdOn: "Compte créé le",
    editTitle: "Modifier mes informations",
    emailNotEditable: "L'adresse e-mail ne peut pas être modifiée depuis cette page.",
    profileSaved: "Tes informations ont été enregistrées.",
    addEmailTitle: "Ajouter une adresse e-mail",
    addEmailHelp:
      "Facultatif. Avec une adresse confirmée, tu pourras réinitialiser ton mot de passe en cas d'oubli et te connecter avec ton identifiant ou ton email. Un lien de confirmation est envoyé à l'adresse saisie.",
    emailToAdd: "Adresse e-mail à ajouter",
    sendConfirmation: "Envoyer le lien de confirmation",
    emailLinkSent:
      "Si l'adresse {email} n'est pas déjà utilisée, un lien de confirmation vient d'y être envoyé. Elle sera enregistrée quand tu cliqueras dessus.",
    securityTitle: "Sécurité",
    securityHelp:
      "Ton mot de passe actuel est demandé. Après le changement, tes autres appareils sont déconnectés.",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe",
    passwordHint: "Au moins {min} caractères.",
    confirmPassword: "Confirmer le nouveau mot de passe",
    confirmMismatch: "La confirmation ne correspond pas au nouveau mot de passe.",
    changePassword: "Changer le mot de passe",
    changingPassword: "Modification…",
    passwordChanged: "Mot de passe modifié. Tes autres appareils ont été déconnectés.",
    sessionTitle: "Session",
    sessionHelp: "Ferme ta session sur cet appareil.",
    signOutButton: "Me déconnecter",
    communityStatsTitle: "Statistiques globales anonymisées",
    currentChoice: "Choix actuel :",
    choiceNone: "pas encore de réponse (tes données ne sont pas utilisées)",
    choiceYes: "tu contribues aux statistiques globales",
    choiceNo: "tu ne contribues pas aux statistiques globales",
    exportTitle: "Exporter mes données",
    exportHelp:
      "Un fichier JSON avec ton profil, tes crises, tes rendez-vous, tes traitements, ta fiche d'urgence et ton choix pour les statistiques globales. Il ne contient ni mot de passe ni jeton de connexion.",
    exportButton: "Télécharger mes données (JSON)",
    exporting: "Création…",
    exportError: "Impossible de créer l'export. Réessaie.",
    // Début du nom du fichier exporté, suivi de la date
    exportFileName: "mes-donnees",
    deleteButton: "Supprimer mon compte",
    deleteHelp:
      "Toutes tes données seront effacées définitivement. Une confirmation avec ton mot de passe est demandée.",
    deleteTitle: "Supprimer définitivement mon compte ?",
    deleteCancelLabel: "Annuler la suppression du compte",
    deleteConfirm: "Supprimer définitivement",
    deleteWarning:
      "Ton compte, tes crises et ta fiche d'urgence seront effacés. Cette action est définitive. Pense à télécharger tes données avant.",
    deletePassword: "Confirme avec ton mot de passe",
  },

  // Libellés des codes stables de crise (repris de features/calendar/options.ts)
  seizure: {
    types: { ...SEIZURE_TYPE_LABELS },
    triggers: { ...SEIZURE_TRIGGER_LABELS },
    noTrigger: NO_TRIGGER_LABEL,
  },

  calendar: {
    pageTitle: "Mon calendrier",
    loading: "Chargement de ton calendrier…",
    previousMonth: "Mois précédent",
    nextMonth: "Mois suivant",
    monthCount: { one: "{count} crise ce mois-ci", other: "{count} crises ce mois-ci" },
    // Nom accessible d'un jour marqué : « 9 décembre : 1 crise notée et 1 rendez-vous »
    dayCount: { one: "{count} crise notée", other: "{count} crises notées" },
    dayAppointments: { one: "{count} rendez-vous", other: "{count} rendez-vous" },
    dayLabel: "{date} : {details}",
    demoBadge: "Exemple · fausses données",
    legendLabel: "Légende",
    legendAppointment: "Rendez-vous",
    appointmentAt: "Rendez-vous · {type} à {time}",
    seeAppointments: "Voir mes rendez-vous",
    noSeizureThatDay: "Aucune crise notée ce jour-là.",
    typeAt: "{type} à {time}",
    details: "Durée : {duration} · Déclencheurs : {triggers}",
    durationNotSpecified: "Non précisée",
    notesValue: "Notes : {notes}",
    editThis: "Modifier cette crise",
    deleteThis: "Supprimer cette crise",
    addSeizure: "+ Noter une crise",
    editTitle: "Modifier la crise",
    newTitle: "Nouvelle crise",
    time: "Heure",
    type: "Type de crise",
    durationLegend: "Durée (facultative)",
    durationHint: "Chiffres uniquement. Ex. 30 s : 0 min 30 s ; 1 min 30 : 1 min 30 s.",
    minutes: "Minutes",
    seconds: "Secondes",
    triggersLegend: "Déclencheurs possibles (facultatif)",
    triggersHint: "Aucune case cochée : aucun déclencheur identifié.",
    notes: "Notes (facultatives)",
    saveError: "Impossible d'enregistrer la crise. Réessaie.",
    deleteError: "Impossible de supprimer la crise. Réessaie.",
    exportTitle: "Exporter pour mon médecin",
    exportPeriod: "Période à exporter",
    periodMonth: "Mois affiché",
    period3m: "3 derniers mois",
    period6m: "6 derniers mois",
    exportAll: "Toutes les crises",
    exportLastMonths: "{months} derniers mois (du {from} au {until})",
    exportEmpty: "Aucune crise sur cette période.",
    exportError: "Impossible de créer le PDF. Réessaie.",
    exportButton: "Exporter en PDF",
    exporting: "Création…",
    deleteTitle: "Supprimer cette crise ?",
    deleteCancel: "Annuler la suppression",
    deleteText: "{type} du {date} à {time}. Cette action est définitive.",
    personalFooter: "Tes crises sont enregistrées dans ton compte.",
    demoFooter: "Exemple : ces données sont fictives et ne sont pas enregistrées.",
  },

  appointments: {
    title: "Mes rendez-vous",
    metaDescription: "Rendez-vous médicaux, historique des consultations et préparation des consultations.",
    intro:
      "Consultations, examens et hospitalisations. Tes rendez-vous sont privés : ils ne sont visibles que par toi et ne sont transmis à aucun professionnel de santé.",
    loading: "Chargement de tes rendez-vous…",
    // Types enregistrés en base par leur libellé français (clé) -> libellé affiché
    types: {
      "Consultation neurologique": "Consultation neurologique",
      "Consultation médicale": "Consultation médicale",
      EEG: "EEG",
      IRM: "IRM",
      Hospitalisation: "Hospitalisation",
      Urgences: "Urgences",
      "Autre examen médical": "Autre examen médical",
    },
    reminders: { ...REMINDER_LABELS },
    nextTitle: "Prochains rendez-vous",
    noUpcoming: "Aucun rendez-vous à venir.",
    noPast: "Aucun rendez-vous passé.",
    manage: "Gérer mes rendez-vous",
    dateAt: "{date} à {time}",
    count: { one: "{count} rendez-vous", other: "{count} rendez-vous" },
    dayName: "{day} {month}",
    dayWithCount: "{day} : {count}",
    legend: "Jours encadrés en violet : rendez-vous à venir. Jours encadrés en gris : rendez-vous passés.",
    onDate: "Le {date}",
    noneThatDay: "Aucun rendez-vous ce jour-là.",
    addThatDay: "+ Ajouter un rendez-vous ce jour",
    addNew: "+ Nouveau rendez-vous",
    upcomingTitle: "À venir ({count})",
    historyTitle: "Historique ({count})",
    cardLabel: "{type} du {date} à {time}",
    cardTitle: "{type} · {date} à {time}",
    notesPrefix: "Notes : ",
    questionsPrefix: "Questions : ",
    observationsPrefix: "Observations : ",
    reminderValue: "Rappel : {reminder}",
    editLabel: "Modifier le rendez-vous {label}",
    prepareLabel: "Préparer la consultation {label}",
    deleteLabel: "Supprimer le rendez-vous {label}",
    prepare: "Préparer la consultation",
    editTitle: "Modifier le rendez-vous",
    newTitle: "Nouveau rendez-vous",
    closeForm: "Fermer le formulaire",
    saveChanges: "Enregistrer les modifications",
    addSubmit: "Ajouter le rendez-vous",
    deleteTitle: "Supprimer ce rendez-vous ?",
    deleteText: "{type} du {date} à {time}. Cette action est définitive.",
    deleteError: "Impossible de supprimer le rendez-vous. Réessaie.",
    recapEyebrow: "{type} du {date}",
    closeRecap: "Fermer le récapitulatif",
    copy: "Copier le texte",
    copied: "Récapitulatif copié.",
    copyFailed: "Copie impossible : sélectionne le texte et copie-le manuellement.",
    recapLabel: "Récapitulatif modifiable",
    recapHelp:
      "Généré à partir de tes crises enregistrées. Relis-le et modifie-le avant de t'en servir : il n'est ni enregistré ni envoyé à qui que ce soit, et ne remplace pas un avis médical.",
    form: {
      date: "Date",
      time: "Heure",
      type: "Type de rendez-vous",
      professional: "Professionnel ou établissement",
      address: "Adresse",
      description: "Description",
      notes: "Notes personnelles",
      questions: "Questions à poser",
      observations: "Observations après la consultation",
      reminder: "Rappel",
      reminderHelp: "Ton choix est enregistré. L'envoi des rappels arrivera dans une prochaine version.",
      saveError: "Impossible d'enregistrer le rendez-vous. Réessaie.",
    },
    // Récapitulatif de consultation (features/appointments/recap.ts)
    recap: {
      heading: "Récapitulatif pour le rendez-vous du {date} à {time} : {type}{who}",
      periodSince: "Période : depuis la dernière consultation du {date} ({type}) jusqu'au {until}",
      periodFallback:
        "Période : {months} derniers mois, du {from} au {until} (aucune consultation précédente enregistrée)",
      count: "Nombre de crises enregistrées : {count}",
      lastSeizures: "Dernières crises : {list}",
      dateAt: "{date} à {time}",
      types: "Types de crises déclarés : {list}",
      perMonth: "Évolution par mois : {list}",
      triggers: "Facteurs associés déclarés : {list}",
      medicationsNotIncluded:
        "Changements de traitement et prises oubliées : non inclus dans ce récapitulatif (voir la page « Mes traitements »).",
      questions: "Questions à poser :",
      noQuestions: "(aucune question préparée)",
    },
  },

  medications: {
    title: "Mes traitements",
    metaDescription: "Suivi personnel des traitements et historique des prises.",
    intro:
      "Note tes traitements et tes prises pour en garder une trace. Tes traitements sont privés : ils ne sont visibles que par toi et ne sont transmis à aucun professionnel de santé.",
    disclaimer:
      "Ce suivi ne remplace ni ta prescription ni l'avis de ton médecin ou de ton pharmacien : pour toute question sur ton traitement, adresse-toi à eux.",
    loading: "Chargement de tes traitements…",
    frequencies: { ...FREQUENCY_LABELS },
    doseUnits: { ...DOSE_UNIT_LABELS },
    reminderOffsets: { ...REMINDER_OFFSET_LABELS },
    status: { taken: "Prise effectuée", missed: "Prise oubliée" },
    // Textes composés par features/medications/format.ts
    atTimes: " à {times}",
    periodSince: "Depuis le {from}",
    periodFromTo: "Du {from} au {until}",
    recordedAtValue: "{date} à {time}",
    actionError: "L'enregistrement a échoué. Réessaie.",
    deleteError: "Impossible de supprimer le traitement. Réessaie.",
    doseLabel: "{name} à {time}",
    recordedOn: "enregistrée le {date}",
    toFill: "À renseigner",
    cancelIntakeLabel: "Annuler l'enregistrement de la prise {label}",
    takenLabel: "Prise effectuée : {label}",
    missedLabel: "Prise oubliée : {label}",
    periodEnded: " · période terminée",
    instructionsPrefix: "Consignes : ",
    remindersValue: "Rappels : {value}",
    remindersOff: "désactivés",
    nextDoses: "Prochaines prises : {list}",
    dateAt: "{date} à {time}",
    editLabel: "Modifier le traitement {name}",
    archiveLabel: "Archiver le traitement {name}",
    reactivateLabel: "Réactiver le traitement {name}",
    deleteLabel: "Supprimer le traitement {name}",
    archive: "Archiver",
    reactivate: "Réactiver",
    remindersTitle: "Rappels ({count})",
    reminderItem: "Prise prévue à {time} : {name}",
    remindersHelp: "Indique ci-dessous si la prise a été effectuée ou oubliée.",
    todayTitle: "Prises du jour · {date}",
    noDoseToday: "Aucune prise prévue aujourd'hui.",
    asNeededTitle: "Si besoin · {name}",
    noIntakeToday: "aucune prise aujourd'hui",
    intakesAt: "prise(s) à {times}",
    recordNowLabel: "Enregistrer une prise maintenant : {name}",
    recordNow: "Enregistrer une prise",
    activeTitle: "Traitements actifs ({count})",
    add: "+ Ajouter un traitement",
    noActive: "Aucun traitement actif.",
    historyTitle: "Historique des prises ({days} derniers jours)",
    noHistory: "Aucune prise enregistrée.",
    deletedMedication: "Traitement supprimé",
    archivedTitle: "Traitements archivés ({count})",
    archivedHelp: "Un traitement archivé n'a plus de prise prévue ni de rappel. Son historique est conservé.",
    noArchived: "Aucun traitement archivé.",
    editTitle: "Modifier le traitement",
    newTitle: "Nouveau traitement",
    addSubmit: "Ajouter le traitement",
    deleteTitle: "Supprimer ce traitement ?",
    deleteText:
      "{name} et tout l'historique de ses prises seront supprimés définitivement. Pour garder l'historique, archive plutôt le traitement.",
    form: {
      name: "Nom du médicament",
      dose: "Dose par prise",
      doseHint: "Telle qu'indiquée sur l'ordonnance, par exemple 500 ou 12,5.",
      unit: "Unité",
      frequency: "Fréquence",
      days: "Jours de prise",
      times: "Horaires de prise",
      timeN: "Horaire de prise {n}",
      removeTimeN: "Retirer l'horaire de prise {n}",
      remove: "Retirer",
      addTime: "+ Ajouter un horaire",
      startDate: "Date de début",
      endDate: "Date de fin (facultative)",
      instructions: "Consignes (facultatif)",
      instructionsHint: "Par exemple les consignes de ton ordonnance (pendant le repas, etc.).",
      reminders: "Rappels",
      enableReminders: "Activer les rappels",
      reminderTime: "Moment du rappel",
      remindersHelp:
        "Les rappels s'affichent en haut de la page « Mes traitements » lorsqu'elle est ouverte. Aucun email ni notification n'est envoyé pour l'instant.",
      saveError: "Impossible d'enregistrer le traitement. Réessaie.",
    },
  },

  emergency: {
    formTitle: "Ma fiche d'urgence",
    saveError: "Impossible d'enregistrer la fiche. Réessaie.",
    print: "Imprimer la fiche",
    loginPromptLabel: "Enregistrer ma fiche",
    loginPrompt:
      "Connecte-toi pour remplir ta fiche directement sur le site : tes informations seront enregistrées et tu pourras la retrouver et l'imprimer à tout moment.",
    loginPromptNoAccount: "Sans compte, tu peux imprimer cette fiche et la remplir à la main.",
    // Gestes proposés à la création de la fiche (une ligne par geste)
    defaultDoList: DEFAULT_DO_LIST,
    defaultDontList: DEFAULT_DONT_LIST,
    form: {
      fullName: "Mon nom complet",
      contactName: "Personne à contacter",
      contactPhone: "Téléphone de cette personne",
      epilepsyType: "Type d'épilepsie",
      usualDuration: "Durée habituelle de mes crises",
      doList: "Gestes à faire (une ligne par geste)",
      dontList: "Gestes à éviter (une ligne par geste)",
      medications: "Médicaments importants",
      allergies: "Allergies",
      neurologistName: "Nom du neurologue",
      neurologistPhone: "Téléphone du neurologue",
    },
    view: {
      eyebrow: "Fiche d'urgence — Épilepsie",
      nameBlank: "Nom :",
      call112: "Appeler le 112",
      contact: "Personne à contacter",
      neurologist: "Neurologue",
      epilepsyType: "Type d'épilepsie",
      usualDuration: "Durée habituelle d'une crise",
      doList: "À faire",
      dontList: "À éviter",
      call112If: "Appeler le 112 si",
      call112When:
        "la crise dure plus de 5 minutes, si les crises se répètent sans réveil complet entre elles, en cas de blessure ou de difficultés respiratoires, ou s'il s'agit d'une première crise.",
      medications: "Médicaments importants",
      allergies: "Allergies",
      blankFooter: "Fiche à compléter à la main. Elle ne constitue pas un avis médical.",
      filledFooter: "Fiche rédigée par le patient. Elle ne constitue pas un avis médical.",
    },
  },

  stats: {
    title: "Mes statistiques",
    communityLink: "Voir les statistiques globales anonymisées de la communauté",
    empty:
      "Aucune crise enregistrée pour l'instant. Les statistiques apparaîtront dès que vous aurez noté des crises dans votre calendrier.",
    noData: "Aucune donnée.",
    total: "Crises enregistrées",
    averageDuration: "Durée moyenne",
    notAvailable: "Non disponible",
    durationsUsed: "Calculée sur {count} crise(s) dont la durée est renseignée",
    noDuration: "Aucune durée exploitable",
    sinceLast: "Depuis la dernière crise",
    days: { one: "{count} jour", other: "{count} jours" },
    perMonth: "Crises par mois (6 derniers mois)",
    byType: "Types de crises",
    byTrigger: "Déclencheurs notés",
    disclaimer:
      "Ces statistiques sont calculées à partir de vos notes. Elles sont descriptives et ne constituent pas un avis médical : parlez-en à votre médecin.",
  },

  // Export PDF du calendrier (features/calendar/export-pdf.ts)
  pdf: {
    title: "Journal des crises d'épilepsie",
    patient: "Patient : {name}",
    period: "Période : {period}",
    generatedOn: "Document généré le {date}",
    summary: "Résumé",
    total: "Nombre total de crises : {count}",
    perMonth: "Par mois : {list}",
    perType: "Par type : {list}",
    averageDuration: "Durée moyenne : {duration} (calculée sur {count} crise(s) dont la durée est renseignée)",
    averageDurationUnavailable: "Durée moyenne : non calculable (durées non renseignées)",
    triggers: "Déclencheurs notés : {list}",
    lastSeizure: "Dernière crise : {date}",
    columns: {
      date: "Date",
      time: "Heure",
      type: "Type",
      duration: "Durée",
      triggers: "Déclencheurs",
      notes: "Notes",
    },
    disclaimer: "Document généré à partir de notes saisies par le patient. Il ne constitue pas un avis médical.",
    page: "Page {page} / {pages}",
    fileName: "journal-crises",
  },

  communityStats: {
    title: "Statistiques globales anonymisées",
    metaDescription: "Tendances anonymisées des crises déclarées par les utilisateurs qui ont accepté de contribuer.",
    intro:
      "Tendances calculées à partir des données des utilisateurs qui ont accepté de contribuer. Ces chiffres sont descriptifs : ils ne constituent pas un avis médical.",
    notComputed: "Les statistiques globales n'ont pas encore été calculées. Reviens demain.",
    // Graphiques
    masked: "Masqué (moins de {min} personnes)",
    noData: "Pas assez de participants pour afficher cette statistique (moins de {min} personnes).",
    grouped: "Autres (petits effectifs regroupés)",
    valueTooltip: "{label} : {value}",
    seizureCount: { one: "{count} crise", other: "{count} crises" },
    monthlyNote:
      "« — » : valeur masquée parce qu'elle concerne moins de {min} personnes, ou pour empêcher de retrouver une valeur masquée par différence.",
    quarter: { first: "1er trimestre {year}", other: "{n}e trimestre {year}" },
    quarterColumn: "Trimestre",
    quarterNote: "« — » : valeur masquée ou regroupée (moins de {min} personnes).",
    // Tableau de bord
    lastUpdate: "Dernière actualisation :",
    dailyRefresh: "(recalcul automatique chaque jour).",
    registeredUsers: "Utilisateurs inscrits",
    contributors: "Participants aux statistiques",
    contributorsHint: "Utilisateurs ayant accepté de partager leurs données anonymisées",
    seizures: "Crises enregistrées",
    seizuresHint: "Par les participants",
    last30: "Crises des 30 derniers jours",
    last30Masked: "Masqué : moins de {min} personnes concernées",
    notEnough: "Les statistiques détaillées s'afficheront quand au moins {min} personnes auront accepté de contribuer.",
    period: "Période",
    periods: { all: "Depuis le début", "12m": "12 derniers mois", "30d": "30 derniers jours" },
    ageBracket: "Tranche d'âge",
    allAges: "Toutes",
    allTypes: "Tous",
    tooFew: " (effectif insuffisant)",
    apply: "Appliquer",
    reset: "Réinitialiser",
    oneFilter:
      "Un seul filtre à la fois entre la tranche d'âge et le type de crise : les croiser permettrait d'isoler une personne.",
    conflict: "Le filtre par type de crise a été ignoré : il ne peut pas être combiné avec une tranche d'âge.",
    filterTooNarrow:
      "Pas assez de personnes concernées pour afficher ce filtre sans risque de les reconnaître. Choisis un filtre plus large.",
    viewSummary: {
      one: "Vue affichée : {view} — {count} crise déclarée par {users} personnes.",
      other: "Vue affichée : {view} — {count} crises déclarées par {users} personnes.",
    },
    monthlyTitle: "Évolution du nombre de crises (12 derniers mois)",
    typesTitle: "Répartition des types de crises",
    agesTitle: "Crises par tranche d'âge (âge au moment de la crise)",
    typesByQuarterTitle: "Évolution de la répartition des types (par trimestre)",
    typesByQuarterCaption: "Part de chaque type de crise par trimestre",
    triggersTitle: "Facteurs déclencheurs déclarés",
    triggersHelp:
      "Une crise peut avoir plusieurs facteurs : les pourcentages peuvent dépasser 100 % au total. Ce sont des associations déclarées par les utilisateurs : elles ne démontrent aucun lien de cause à effet médical. Pour comparer selon le type de crise, choisis un type dans les filtres.",
    triggersByQuarterCaption: "Part des crises associées à chaque facteur, par trimestre",
    treatmentsTitle: "Traitements en cours déclarés",
    treatmentsHelp:
      "Sur l'ensemble des participants, quels que soient les filtres. Les noms saisis sont regroupés par substance active (sans dose) ; un nom non reconnu compte dans « Autre traitement ». Les familles sont une présentation simplifiée, pas un avis médical.",
    withTreatmentTitle: "Participants avec ou sans traitement",
    withTreatmentLabel: "Participants avec ou sans traitement en cours",
    byCategoryTitle: "Participants par famille de traitement",
    byMedicationTitle: "Médicaments les plus déclarés",
    otherMedication: "Autre traitement (non reconnu)",
    methodTitle: "D'où viennent ces chiffres ?",
    methodItems: [
      "Seuls les utilisateurs qui ont accepté explicitement de contribuer sont comptés. Ils peuvent retirer leur accord à tout moment ; le retrait s'applique au calcul suivant.",
      "Aucun nom, email, identifiant, note ni rendez-vous n'est utilisé. Le calcul ne garde que des totaux : aucune donnée individuelle n'est conservée ni publiée.",
      "Toute valeur concernant moins de {min} personnes est masquée, ainsi que les valeurs qui permettraient de la retrouver par différence. Les filtres trop précis sont désactivés.",
      "Les crises datées dans le futur sont ignorées. L'âge est calculé à partir de l'année de naissance seule (à un an près).",
      "Ces statistiques décrivent les déclarations des utilisateurs de l'application : elles ne sont pas représentatives de toutes les personnes avec une épilepsie et ne remplacent pas un avis médical.",
    ],
    participate: "Pour participer ou retirer ton accord :",
    accountLink: "gestion du compte",
    // Libellés des codes de l'instantané
    ageBrackets: {
      UNDER_12: "Moins de 12 ans",
      "12_17": "12 à 17 ans",
      "18_25": "18 à 25 ans",
      "26_35": "26 à 35 ans",
      "36_45": "36 à 45 ans",
      "46_60": "46 à 60 ans",
      OVER_60: "Plus de 60 ans",
      UNKNOWN: "Âge non renseigné",
    },
    treatmentStatus: {
      WITH: "Au moins un traitement en cours renseigné",
      WITHOUT: "Aucun traitement en cours renseigné",
    },
    medicationCategories: {
      SODIUM: "Bloqueurs des canaux sodiques",
      SV2A: "Modulateurs de la protéine SV2A",
      BENZODIAZEPINE: "Benzodiazépines",
      GABA: "Autres traitements GABAergiques",
      CALCIUM: "Bloqueurs des canaux calciques",
      BROAD: "Mécanismes multiples ou autres",
      OTHER: "Non classé",
    },
    // Consentement
    promptTitle: "Aider la communauté avec des statistiques anonymes",
    infoShared:
      "Si tu acceptes, tes crises (date, type et déclencheurs), le nom de tes traitements en cours (sans la dose) et, si tu la donnes, l'année de naissance de la personne suivie servent à calculer chaque jour des statistiques globales. Ton nom, ton email, ton identifiant, tes notes et tes rendez-vous ne sont jamais utilisés.",
    infoThreshold:
      "Seuls des totaux portant sur au moins {min} personnes sont publiés : personne ne peut retrouver tes données. Ta participation est facultative et tu peux la retirer à tout moment dans la gestion du compte ; le retrait s'applique au calcul suivant (sous 24 heures).",
    seeStats: "Voir les statistiques globales",
    consentQuestion: "Contribuer aux statistiques globales anonymisées ?",
    consentYes: "Oui, j'accepte que mes données soient utilisées de façon anonyme",
    consentNo: "Non, je ne souhaite pas contribuer",
    birthYear: "Année de naissance de la personne suivie (facultatif)",
    birthYearHelp: "Sert uniquement à classer les crises par tranche d'âge. Laisse vide pour ne pas la donner.",
    submit: "Valider mon choix",
    savedYes: "Merci ! Tes données anonymisées seront prises en compte au prochain calcul.",
    savedNo: "Ton choix est enregistré : tes données ne sont pas utilisées pour les statistiques globales.",
    chooseError: "Choisis si tu acceptes de contribuer ou non.",
    invalid: "Informations invalides.",
    // Outils de développement
    devTitle: "🛠 Outils de développement (absents en production)",
    devSeed: "Ajouter des utilisateurs fictifs",
    devSeeding: "Création…",
    devRefresh: "Actualiser les statistiques maintenant",
    devRefreshing: "Calcul…",
    devRemove: "Supprimer les utilisateurs fictifs",
    devRemoving: "Suppression…",
    devSeeded: "{users} utilisateurs fictifs créés ({consenting} consentants, {seizures} crises). Actualise maintenant les statistiques.",
    devRefreshed: "Statistiques recalculées : {contributors} participant(s), instantané du {day}.",
    devRemoved: "{users} utilisateur(s) fictif(s) supprimé(s). Actualise les statistiques pour mettre la page à jour.",
  },

  // Pages d'information. Les descriptions (associations, annuaire, fiches traitements) et les
  // articles externes sont des contenus rédigés en français : ils ne sont pas traduits.
  information: {
    // Avertissement affiché dans les autres langues ; vide en français
    frenchOnly: "",
    jumpToCountry: "Aller à un pays",
    countries: { fr: "France", be: "Belgique", ch: "Suisse" },
    newTab: " (s'ouvre dans un nouvel onglet)",
    verifiedOn: "Informations vérifiées le",
    directory: {
      title: "Annuaire des centres spécialisés",
      metaDescription: "Annuaires officiels et centres spécialisés dans l'épilepsie en France, en Belgique et en Suisse.",
      intro:
        "Des annuaires officiels et des centres hospitaliers spécialisés dans l'épilepsie. Nous ne listons pas de médecins : votre médecin ou votre neurologue reste le mieux placé pour vous orienter vers le bon centre.",
      kinds: { annuaire: "Annuaire officiel", centre: "Centre hospitalier" },
      visit: "Ouvrir le site de {name}",
      disclaimer:
        "Ces liens sont donnés à titre d'information. En cas d'urgence, appelez les secours. Ce site ne remplace pas un avis médical.",
    },
    associations: {
      title: "Associations",
      metaDescription: "Associations d'aide aux personnes épileptiques en France, en Belgique et en Suisse.",
      intro:
        "Des associations qui informent, accompagnent et soutiennent la recherche. Chaque fiche renvoie vers le site officiel, qui reste la référence.",
      visit: "Visiter le site de {name}",
      disclaimer: "Ces liens sont donnés à titre d'information. Ce site ne remplace pas un avis médical.",
    },
    treatments: {
      title: "Traitements",
      metaDescription: "Présentation générale des grandes familles de traitements de l'épilepsie.",
      intro:
        "Une présentation générale des grandes familles de traitements, à titre d'information. Cette page ne donne ni dose ni conseil personnalisé : le choix d'un traitement relève de l'équipe médicale qui vous suit.",
      devPreview:
        "Aperçu de développement : une partie du contenu attend encore une relecture médicale. Cette page n'est pas publiée en production.",
      sources: "Sources",
      sourcesVerified: "Sources vérifiées le {date}.",
      reviewedBy: "Relu par {reviewer} le {date}.",
      reviewPending: "Relecture médicale en attente.",
      disclaimer: "Ce site ne remplace pas un avis médical. En cas d'urgence, appelez les secours.",
    },
    articles: {
      title: "Articles sur l'épilepsie",
      intro:
        "Sélection d'articles publiés par Épilepsie-France et la Fondation Française pour la Recherche sur l'Épilepsie. Chaque article renvoie vers sa page d'origine. Ces informations ne remplacent pas un avis médical.",
      failed: "Impossible de charger les articles de : {sources}.",
      empty: "Aucun article disponible pour le moment.",
      read: "Lire l'article",
      readOn: "Lire l'article sur {source}",
      close: "Fermer l'article",
    },
  },

  // Pages légales : le texte français fait foi et n'est pas traduit
  legal: {
    privacyTitle: "Politique de confidentialité",
    privacyDescription: "Données collectées, finalité, hébergement, durée de conservation et droits.",
    noticeTitle: "Mentions légales",
    // Avertissement affiché dans les autres langues ; vide en français
    frenchOnly: "",
  },

  about: {
    intro:
      "Calendrier Épilepsie est un outil gratuit et open source pour noter ses crises, suivre ses traitements et préparer ses rendez-vous médicaux. Il est pensé pour les personnes épileptiques francophones et pour leurs proches.",
    whyTitle: "Pourquoi ce site",
    whyText:
      "À chaque consultation, le médecin demande combien de crises sont survenues, quand et dans quelles circonstances. De mémoire, ces informations sont difficiles à retrouver. Ce site permet de les noter au fil des jours, puis de les relire ou de les exporter en PDF pour le rendez-vous.",
    whyResources:
      "Il rassemble aussi des ressources utiles en France, en Belgique et en Suisse : articles, associations, annuaire de spécialistes et fiches sur les traitements.",
    valuesTitle: "Nos engagements",
    values: {
      free: { title: "Gratuit", text: "Toutes les fonctionnalités sont accessibles, sans abonnement ni publicité." },
      privacy: { title: "Données privées", text: "Ton journal n'est visible que par toi et tes données ne sont jamais vendues." },
      openSource: {
        title: "Open source",
        text: "Le code est public : chacun peut vérifier son fonctionnement et proposer des améliorations.",
      },
      simple: { title: "Simple", text: "Une crise se note en quelques secondes, sur téléphone comme sur ordinateur." },
    },
    notMedicalTitle: "Ce que ce site n'est pas",
    notMedicalText:
      "Calendrier Épilepsie n'est pas un dispositif médical et ne remplace pas l'avis d'un médecin. Il ne pose aucun diagnostic et ne conseille aucun traitement : parle toujours de tes questions à ton neurologue.",
    projectTitle: "Un projet ouvert",
    projectText:
      "Le site est développé bénévolement. Une idée, un bug, une traduction : toutes les contributions sont les bienvenues.",
    sourceCode: "Voir le code source",
    contactUs: "Nous contacter",
  },

  contact: {
    intro:
      "Une question sur le site, une idée d'amélioration ou un problème à signaler ? Choisis le moyen qui correspond à ta demande.",
    emergencyTitle: "Urgence ou question médicale",
    // {samu} et {eu} reçoivent les numéros 15 et 112, mis en gras
    emergencyText:
      "Ce site ne peut répondre ni aux urgences ni aux questions médicales. En cas d'urgence, appelle le {samu} ou le {eu}. Pour une question sur ta santé ou ton traitement, adresse-toi à ton médecin ou à ton neurologue.",
    channelsTitle: "Nous écrire",
    channelsIntro: "Ces liens ouvrent GitHub, où le projet est hébergé : un compte gratuit est nécessaire pour écrire.",
    channels: {
      feedback: {
        title: "Proposer une idée ou signaler un bug",
        text: "Ta demande est suivie publiquement jusqu'à sa résolution.",
      },
      security: {
        title: "Signaler une faille de sécurité",
        text: "Signalement privé, visible uniquement par l'équipe du projet.",
      },
      contribute: {
        title: "Contribuer au projet",
        text: "Guide pour proposer du code, une correction ou une traduction.",
      },
    },
    publicWarningTitle: "Les demandes sur GitHub sont publiques",
    publicWarning:
      "N'y écris jamais d'information sur ta santé, ton adresse email ni aucune autre donnée personnelle. Pour une capture d'écran, utilise le calendrier d'exemple de l'accueil.",
    privacyText: "Pour savoir quelles données sont conservées et comment exercer tes droits, consulte la {link}.",
    privacyLink: "politique de confidentialité",
    supportTitle: "Être accompagné",
    supportIntro: "Pour échanger avec d'autres personnes concernées ou trouver un spécialiste près de chez toi.",
  },

  notFound: {
    title: "Page introuvable",
    text: "Cette page n'existe pas ou a été déplacée.",
    home: "Retour à l'accueil",
  },

  // Messages d'erreur : les schémas et les actions les produisent en français, qui sert de
  // clé. Le français n'a rien à traduire ; les autres langues associent chaque message
  // français à sa traduction (voir errors dans en.ts).
  errors: {} as Record<string, string>,
};

// Type d'un dictionnaire : les mêmes clés que le français, chaque texte étant une chaîne
export type Messages = typeof fr;
