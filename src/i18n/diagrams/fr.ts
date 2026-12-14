import type { DiagramCopy } from '../index'

export const frDiagrams: DiagramCopy = {
  stages: {
    mods: [
      {
        title: 'Les fichiers',
        text: 'Trois petits fichiers et la fonction qui enregistre les hooks.',
      },
      { title: 'L’objet $', text: 'Comment le mod atteint l’écran, le stockage et le réseau.' },
      { title: 'Lancer et tester', text: 'L’installer, le recharger, le valider et le tester.' },
      { title: 'Où il s’affiche', text: 'Le terminal, l’app de bureau, VS Code et le mobile.' },
      {
        title: 'Réutiliser avec soin',
        text: 'Ce que demande la licence MIT quand vous réutilisez du code de Narsil.',
      },
    ],
    mastermind: [
      { title: 'Les pièces', text: 'Le mod, le hub local et ce que chaque session rapporte.' },
      { title: 'La fenêtre', text: 'La carte mentale en direct, les panneaux et le chat.' },
      {
        title: 'Votre voix',
        text: 'Autorisations et questions, dictée, lecture, approbation.',
      },
      { title: 'Planifier le travail', text: 'Projets, orchestrateur, Plan et Avertissements.' },
      { title: 'Veiller', text: 'Les vulnérabilités, et les niveaux et humeurs de Narsil.' },
      {
        title: 'Verrouiller',
        text: 'Chaque clé, où elle vit et ce qui quitte votre PC.',
      },
    ],
    android: [
      {
        title: 'Ce que c’est',
        text: 'Une application qui réunit claude.ai et les alertes de Narsil.',
      },
      {
        title: 'Héberger Claude',
        text: 'Une WebView, les scripts de la page et où va chaque lien.',
      },
      { title: 'Dans la page', text: 'La bande et le menu latéral avec vos limites.' },
      { title: 'L’apparence', text: 'Les couleurs de Narsil, claires le jour et sombres la nuit.' },
      {
        title: 'Les alertes',
        text: 'Des notifications natives depuis ntfy, scellées avec votre clé.',
      },
    ],
    watch: [
      { title: 'Ce que c’est', text: 'Vos limites et vos conversations sur une montre Wear OS.' },
      { title: 'Lire l’état', text: 'Le sujet ntfy du mod, lu et ouvert.' },
      { title: 'Sur le cadran', text: 'Une tuile avec deux anneaux et une complication.' },
      {
        title: 'L’application',
        text: 'Chaque conversation, la configuration et la mise à jour toutes les 15 minutes.',
      },
    ],
  },
}
