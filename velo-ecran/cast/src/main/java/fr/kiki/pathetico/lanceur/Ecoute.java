package fr.kiki.pathetico.lanceur;

/* (8/12) Un écouteur de notifications vide : Android ne laisse lire et commander la session multimédia d'une autre appli (SmartTube :
   position, pause, aller à un moment) qu'à un écouteur permis. Le lanceur se le permet lui-même en administrateur
   (« cmd notification allow_listener », NbaNuit.lancerVideo). Il ne lit aucune notification. */
public class Ecoute extends android.service.notification.NotificationListenerService {}
