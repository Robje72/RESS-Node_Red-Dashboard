[English](README.md) · [Nederlands](README.nl.md) · [Deutsch](README.de.md) · **Français** · [Español](README.es.md)

# Victron RESS – tableau de bord Node-RED pour le Cerbo GX

Flows Node-RED pour un Victron Cerbo GX capables de basculer entre **VRM Dynamic ESS (DESS)** et un planning propre de
blocs d'un quart d'heure (**RESS**) basé sur les prix au quart d'heure d'EnergyZero. Ils comprennent un tableau de bord (Node-RED Dashboard 2.0)
de six pages, une liaison avec l'[app RESS](https://github.com/Robje72/RESS-App) via MQTT, une page Borne de recharge avec minuterie et coûts, et une page JK-BMS.

> **Remarque :** ce README décrit <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Toutes les captures d'écran proviennent des builds 78, 80 et 81, réalisées avec des données d'exemple. Les parties qui ne sont pas encore construites sont marquées **(prévu)**.
>
> Le tableau de bord lui-même existe en anglais, néerlandais, allemand, français et espagnol ; les mots d'écran de ce README sont les mots français du tableau de bord. Les captures montrent le tableau de bord en anglais. La version principale de ce README est la version [anglaise](README.md).

> **Installer ou mettre à jour ?** Suivez [INSTALL.fr.md](INSTALL.fr.md) : d'un GX vide à un tableau de bord qui fonctionne, la mise à jour d'un tableau de bord existant et le module d'accès.

### Démo dans le navigateur

[`demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html`](demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html) contient tout le tableau de bord dans un seul fichier. Téléchargez-le et ouvrez-le dans un navigateur ; aucune installation ni connexion internet n'est nécessaire.

![Démo dans le navigateur](docs/readme/0c-demo.png)

- Les vrais flows et écrans de ce build tournent dans le navigateur sur une installation simulée : une batterie domestique de 16 kWh, des panneaux solaires, une borne de recharge avec voiture et un JK-BMS. Les données et les prix sont inventés et rien n'est piloté.
- En bas, vous rejouez une journée d'été ensoleillée : démarrer, mettre en pause, accélérer (jusqu'à 900×) et aller à tout moment avec le curseur, aussi en arrière.
- Tous les boutons, les paramètres, la session d'apprentissage, l'historique et le guide fonctionnent sur la batterie simulée, en cinq langues.
- Avec **Simulation**, vous changez la météo, branchez la voiture, ajoutez 3 kW de consommation ou affichez le tableau de bord comme Administrateur, Utilisateur ou Invité.

### Dernières modifications

| Build | Modifications |
| --- | --- |
| 81 | **Planning plus calme** : la nuit, les heures de début de la charge et de la décharge changeaient parfois toutes les quelques minutes entre des quarts d'heure presque aussi chers. Désormais, le planning ne change que si l'avantage total est suffisant, ou si la batterie risque sinon de se vider. Vous réglez la limite avec *Changer l'heure de début à partir de* (*Paramètres* > 2), 0,02 € par défaut. **Puissance de charge réelle** : le planning calcule avec ce que la batterie a vraiment atteint les 7 derniers jours, si c'est moins que la puissance réglée. **Journal** : une ligne quand une charge est prévue mais que la batterie ne se charge pas. **Liaison avec l'app** : le nouveau paramètre et la puissance de charge atteinte |
| 80 | **Déroulement** (page *RESS*) : une fenêtre avec tous les quarts d'heure écoulés d'une journée. Pour chaque quart d'heure, vous voyez ce qui était prévu et ce qui s'est réellement passé : mode, kWh de la batterie, solaire, consommation et SoC, avec la raison en cas d'écart. En haut figurent les totaux et l'écart sur 7 jours. **Avertissement** : si 2 quarts d'heure de charge ou de décharge prévus échouent de suite sans raison connue, une fenêtre s'affiche sur chaque page. **Décalage** : si le solaire, la consommation, la charge ou la décharge s'écarte dans le même sens 5 des 7 derniers jours, vous recevez une notification. **Panneaux solaires** : le rendement mesuré, maintenant et un an plus tôt. RESS ne modifie aucun paramètre pour autant. **Liaison avec l'app** : les avertissements et le déroulement sont prêts pour l'app |
| 79 | **La batterie se recharge de nouveau selon le planning** : quand un bloc de charge avait atteint son objectif et que RESS y ajoutait ensuite des quarts d'heure, la batterie ne se chargeait pas pendant ces nouveaux quarts d'heure. C'est corrigé (erreur depuis le build 74). **Blocs de charge et de décharge dans l'application** : les blocs passés affichent les kWh réellement mesurés ; ils indiquaient souvent 0,0. **Sauvegarde** : le nom du fichier commence maintenant par `RESS-Backup` et contient le nom de version et le numéro de build. Les anciennes sauvegardes restent utilisables. **Module d'accès 1.5.1**, nécessaire seulement pour le nouveau nom |
| 78 | **Paramètres** : chaque partie s'ouvre et se ferme d'un clic, et reste ainsi tant que vous êtes connecté. *Formules à partir d'une date* se trouve maintenant dans une fenêtre. **Appareils externes** (nouvelle colonne 9) : par exemple un ESP32 sur votre pompe à chaleur ou votre ventilation s'annonce lui-même, et une fois associé, RESS affiche ce qu'il mesure. **Niveau de batterie de la voiture** : avec un dongle OBD2 dans la voiture et un ESP32 comme lecteur, RESS remplit lui-même *Batterie au départ* pour la *Recharge intelligente*. **Bonus solaire** : indiquez combien de kWh votre fournisseur rémunère par an ; ensuite RESS calcule avec la formule de vente normale. **Conservation** : vous choisissez séparément combien de temps les données restent sur le Cerbo et sur la carte SD, et vous voyez quand ce sera presque plein. Le Cerbo n'efface un mois que lorsqu'il est aussi sur la carte. **Statistiques** : la légende affiche maintenant aussi le total de chaque type. **Clavier** : le menu latéral et le verrouillage demandent un second appui maintenu une demi-seconde ; le *Journal* s'utilise avec les flèches. **Récupération depuis VRM** : vous voyez ce qui ne va pas et à partir de quelle date il y a des données. **Accès** : un fichier manquant pour les codes QR se remet avec un seul bouton. **Flows** : tous les groupes sont plus rapprochés et ne sortent plus de l'écran. **Module d'accès 1.5.0** ; avec un module plus ancien, tout le reste continue de fonctionner. **Nom de version** : le tableau de bord s'appelle maintenant Pre-release 1.0.0. Le numéro de build continue simplement. Le fichier contenant tous les flows s'appelle maintenant `RESS-Node_Red-Dashboard_…_buildN_….json` |
| 77 | **Statistiques** : les boutons Hier, Aujourd'hui, Demain, Semaine et Mois et la date de *Historique* restent visibles quand vous faites défiler la page. **Rendement des onduleurs** (*Santé de la batterie* > *Par mois*) : ce qui reste à la charge et à la décharge, par mois et par puissance. **Capacité batterie** (*Paramètres* > 4) doit être d'au moins 1 kWh. Si elle vaut encore 0, RESS ne la modifie pas : un message apparaît et la batterie reste en veille jusqu'à ce que vous indiquiez la taille. **Nettoyage** : *Écart de bloc minimal*, *Quarts d'Heure Décharge Max par Cycle* et *Quarts d'heure de charge max par cycle* n'avaient plus d'effet depuis le build 61 et ont disparu, tout comme l'ancienne planification par jour. Le résultat du planning reste identique. **Lien avec l'app** : l'app voit quel build tourne et reçoit le rendement par mois. **Démo** : le numéro de build figure dans le nom du fichier |
| 76 | **Recharge intelligente sans interruption** : la voiture commence au meilleur moment et charge jusqu'à l'objectif. Pendant les quarts d'heure les plus chers, elle passe à 6 A au lieu de s'arrêter, pour rester éveillée. L'équilibrage après 100 % se fait aussi à 6 A. **Borne de nouveau sur Arrêt** : quand la charge est terminée, le *Mode minuterie* revient de lui-même sur *Arrêt*. La charge prolongée ne s'arrête plus non plus trop tôt quand la borne indique *Chargé*. **Sauvegarde proposée** : lors d'une nouvelle installation ou sur un Cerbo réinitialisé, RESS demande si vous voulez restaurer une sauvegarde trouvée, puis si votre historique peut aussi être récupéré de la carte SD. **Code PIN oublié ?** : avec votre date de naissance et une question de sécurité, vous choisissez vous-même un nouveau code PIN. Si vous ne vous en souvenez plus, les administrateurs reçoivent une notification et créent un code PIN provisoire. **Accès en déplacement** : explications pour un VPN avec Tailscale. **Module d'accès 1.4.0** ; avec un module plus ancien (à partir de 1.2.8), le reste continue de fonctionner |
| 75 | **Remplace le build 74.** **Vos paramètres restent en place** : à l'importation et après un redémarrage, RESS ne modifie jamais une valeur que vous avez saisie. **Formules à partir d'une date** (*Paramètres* > colonne 2) : saisissez à l'avance les formules pour 2027 ; elles prennent effet toutes seules le jour choisi. **Corriger les montants** : si vos formules étaient fausses, RESS recalcule les montants dans *Statistiques*, uniquement quand vous cliquez. **L'ajustement automatique** peut être désactivé pour la *Consommation de nuit* et pour la *Durée de charge maximale à 100% de SoC*. **Batterie domestique** : la charge prolongée jusqu'à la tension maximale ne commence qu'à partir d'un pourcentage que vous choisissez, 100 % par défaut. **Borne de recharge** : la charge ne s'arrête plus trop tôt au statut *Chargé*. La voiture n'a fini que lorsqu'elle ne demande presque plus de courant pendant 5 minutes, et après 100 % elle peut continuer pour équilibrer ses cellules (60 minutes au maximum par défaut). Si elle ne démarre pas, RESS réessaie quelques fois. Si elle charge plus lentement que choisi, la raison est indiquée. **RESS** : la barre des blocs montre en rose quand la voiture charge. **Historique** : un graphique de la puissance de charge de la voiture toutes les 10 secondes. **Module d'accès 1.3.0** ; avec un module plus ancien (à partir de 1.2.8), les sauvegardes et la carte SD continuent de fonctionner |
| 74 | **Les prix de demain** sont de nouveau récupérés d'eux-mêmes, à chaque heure pleine de 13:00 à 21:00 inclus ; ensuite, vous pouvez les demander vous-même avec *Recalculer Prix et Blocs Maintenant*. **Redémarrage** : prix, prévision solaire, mode manuel et notifications sont conservés quand Node-RED redémarre. **Surveillance** : s'il manque des prix ou la prévision solaire, vous lisez pourquoi, quand RESS réessaie et ce que fait la batterie entre-temps. **Charge complète hebdomadaire** (*Paramètres* > colonne 4, désactivée par défaut) : une fois par semaine à 100 % pour équilibrer les cellules, le jour de votre choix. Si ce jour est cher et qu'aucune charge n'est prévue, RESS la reporte, et vous voyez pourquoi. **Journal sur la carte SD** : ce que RESS a prévu, fait et signalé, à consulter et télécharger par jour. **Statistiques** : une charge planifiée et démarrée de la voiture compte dans la prévision, et l'*Historique* s'ouvre replié. **Corrigé** : avec plusieurs blocs de charge le même jour, chaque bloc a son propre objectif, et la *Recharge intelligente* ne dit un prix estimé que s'il l'est. Module d'accès 1.2.9 (nécessaire seulement pour le journal) |
| 73 | **Montants dans Statistiques** : chaque tuile indique aussi ce que cela a coûté ou rapporté, avec le prix moyen par kWh, pour Hier, Aujourd'hui, Demain, Semaine et Mois. **Sauvegarde** (auparavant *Exporter*) : gardez jusqu'à 5 sauvegardes sur le Cerbo, ou sur une clé USB, une carte SD, un ordinateur ou un téléphone, et restaurez-les depuis la même liste. **Carte SD** : chaque nuit une copie de votre historique, une fenêtre si quelque chose ne va pas ou si la carte est pleine à 75%, et *Retirer la carte SD* pour l'enlever sans risque. **Minuterie intégrée** : le flow séparé *Victron custom laadplanner* n'est plus nécessaire. **Recharge intelligente** n'affiche que l'utile pour chaque mode de minuterie, comme l'application. **Tarifs 2027** : nouvelles formules par défaut sans taxe énergie sur l'injection ; vos propres formules ne changent pas. **Plus sûr** : les fichiers ne sont plus abîmés par une coupure de courant pendant l'écriture, et chaque commande de l'application qui installe ou enregistre quelque chose demande un Administrateur. Installez le module d'accès 1.2.8 (fenêtre dans le tableau de bord) |
| 72 | **Importer** figure désormais sur les trois écrans de la première installation et, jusqu'à la première connexion d'un Administrateur, aussi sur l'écran de connexion. Vous voyez chaque différence séparément, ou *Aucune différence*, et rien ne change avant *Êtes-vous sûr ?* et *Continuer*. **Nouveau module d'accès** : dès qu'un build apporte un module plus récent, le tableau de bord ouvre *Paramètres* avec une fenêtre pour l'installer. **Charge intelligente** : *Démarrer minuterie* juste après une modification calcule d'abord, puis démarre avec les nouvelles valeurs. **Liaison avec l'app** : l'importation est aussi possible sur un Cerbo qui n'a pas encore d'Administrateur. **Module d'accès 1.2.7** |
| 71 | **Plus rapide** : la planification calcule environ vingt fois plus vite, avec le même résultat. Les boutons et les heures réagissent de nouveau immédiatement ; le message *Pas de réponse du Cerbo* n'apparaît plus que si le Cerbo ne répond vraiment pas. **Borne de recharge** : le *Mode minuterie*, les heures, 10 ou 16 A et les données de la recharge intelligente ne sont enregistrés qu'avec *Démarrer minuterie*. Sans démarrage, tout revient aux valeurs par défaut dès que vous changez de page ou actualisez. *Enregistré* apparaît immédiatement et les messages sont plus grands, au milieu de l'écran. **Gestion de l'énergie** : en veille, *Mode actif* indique quand commence la prochaine charge ou décharge. **Statistiques** passe toute seule au nouveau jour à minuit. Les **Paramètres** se remplissent de nouveau après une connexion perdue, et l'enregistrement n'est possible qu'une fois les champs remplis. Après un rechargement, les données précédentes s'affichent aussitôt |
| 70 | **Première installation** : un Cerbo vide démarre avec une fenêtre en trois étapes (module d'accès, Administrateur avec code PIN, onduleurs et raccordement). D'ici là, la batterie reste en veille et les autres pages restent fermées. **Réglage rapide** (Paramètres > 1) : RESS reconnaît les onduleurs sur le Cerbo et calcule la limite de raccordement et les puissances. **Exporter et importer** (Paramètres > 7) : tous les paramètres dans un seul fichier, chiffré avec le code PIN de l'Administrateur. Le **module d'accès 1.2.6** peut être installé ou mis à jour depuis le tableau de bord ; l'écran d'accueil propose *Voir la démo*. Le **rendement du système** des panneaux s'ajuste tout seul (interrupteur, Paramètres > 6). **Plus rapide** : toutes les pages sont préchargées après la connexion, chaque page affiche *Chargement…* tant qu'il n'y a rien, et le Cerbo calcule moins. **Borne de recharge** : chaque clic montre qu'il est arrivé, et pourquoi quelque chose n'est pas possible. **Recalculer Prix et Blocs Maintenant** affiche une fenêtre avec le résultat. **Statistiques** : flèche gauche/droite ne change que la période ; Réseau est rouge dans les graphiques de l'Historique, vert pour la production solaire. La fin de la journée s'écrit partout 00:00, chaque quart d'heure de veille a sa propre ligne et le bouton de déconnexion indique le rôle. **Liaison avec l'application** : première installation, réglage rapide, exportation, importation et rendement du système ; les quarts d'heure de charge prévus n'affichent plus 0 kWh ; plus d'ancienne planification quand RESS est désactivé |
| 69 | **Interrupteur principal RESS** (Node-RED, onglet 0. Toegang, groupe du haut) : coupe tout le tableau de bord avec toutes ses fonctions. RESS libère proprement les onduleurs et le vérifie, Victron gère lui-même la batterie et les statistiques continuent de mesurer. L'écran montre alors si Dynamic ESS est activé, ainsi que les chiffres du jour. **Planification** : RESS garde toujours assez pour la maison jusqu'à la charge suivante, regarde pour cela 48 heures à l'avance et montre, après le dernier prix connu, une planification provisoire sur des prix moyens. **Session d'apprentissage** : pendant le test de la batterie, tous les autres boutons de toutes les pages sont gris, avec une explication au clic ; si la voiture est en charge, la session ne démarre pas. **Paramètres > 8. Actualisation** : les mêmes intervalles pour le tableau de bord et l'application, avec la consommation des deux. **Liaison avec l'app** : la courbe prévue de la batterie est de nouveau juste, et l'application reçoit l'état de l'interrupteur principal, la session d'apprentissage et la planification provisoire. **Statistiques** : la température extérieure est enregistrée par quart d'heure pour plus tard |
| 68 | **Paramètres > 8. Actualisation** (nouvelle colonne) : choisissez la fréquence d'actualisation de chaque page, de l'application et de la prévision solaire, avec la consommation mesurée par choix et un total du jour. *Actualiser seulement la page ouverte* est activé par défaut et économise environ deux tiers des données d'un tableau de bord ouvert. **Recharge intelligente** reste active après un redémarrage de Node-RED, et le minuteur de l'application ne peut plus perturber une session en cours. **Statistiques > Demain** indique maintenant si les prix manquent encore, si le planning est en cours de calcul ou si l'écart de prix est trop faible pour un cycle. **Liaison app** : voir et commander la recharge intelligente, chaque jour de History, la prévision pour aujourd'hui et demain, le solaire vers la batterie par quart d'heure, la santé de la batterie avec la session d'apprentissage (planifier, démarrer et régler avec le code PIN d'un administrateur) et Actualisation. L'affichage dans l'application demande une mise à jour de celle-ci. **README** : captures d'écran en anglais et nouvelles images |
| 67 | **Santé de la batterie** : nouvelle page qui tient sur un seul écran de PC, avec les étapes, les coûts et un graphique de la puissance, du courant et de la tension mesurés par les onduleurs. La session d'apprentissage décharge à pleine puissance (*Décharge jour max*) et charge aussi vite que permis à ce moment. Au choix *La plus rapide*, *La moins chère* ou *Démarrer maintenant* ; le temps sans réserve est en rouge. **Recharge intelligente** : le pourcentage prévu est maintenant juste à 10 A et à 16 A, aussi avant le départ. **RESS** : quarts d'heure à moitié jaunes quand le solaire va dans la batterie. **Statistiques** : ordre *Hier, Aujourd'hui, Demain* ; *Demain* est gris tant que les prix ne sont pas connus ; dans *Historique*, une seule partie est ouverte à la fois. **Paramètres** : la colonne 1 tient à nouveau à l'écran (explication derrière le **?**), les champs calculés ont un fond clair. **Menu latéral** : *Verrouiller* et *Se déconnecter* aussi avec les flèches. Le manuel a la largeur d'une colonne de Paramètres. Dernières traductions ajoutées, aussi celles des notifications |
| 66 | **Traductions complétées** : *Statistiques > Historique* est maintenant entièrement dans la langue choisie (aussi la date, les graphiques et les tableaux sur un téléphone), de même que les libellés *Batterie*, *Onduleurs*, *Réseau*, *Contrôle externe (ESS)*, *Veille Manuelle* et le titre de l'analyse batterie dans Gestion d'énergie, ainsi que les jours et la ligne de source dans Statistiques. **Borne de recharge sur un téléphone** : le bouton *Recharge intelligente* et les autres modes de minuterie tiennent à l'écran |
| 65 | **Guide dans le tableau de bord** : le **?** à droite de la barre supérieure ouvre un panneau avec l'aide par page (la partie est montrée à l'écran), des guides avec *Me guider pas à pas*, les messages, les touches et une recherche. Chaque champ de Paramètres a un **?** avec une explication, la valeur actuelle, la valeur par défaut et les limites. En cinq langues. **Santé de la batterie** (nouvelle page) : santé, capacité, rendement et résistance interne de la batterie domestique, mesurés avec une *session d'apprentissage* (une fois complètement pleine et vide à puissance fixe) et en continu par mois. **Liaison avec l'app** : le planning contient aussi la production solaire prévue par quart d'heure (`zon`, kWh). **Traductions** : le mode veille porte partout le même nom. La recharge intelligente tient maintenant sur un téléphone |
| 64 | **Recharge intelligente avec profil de voiture** (Borne de recharge, mode de minuterie *Recharge intelligente*) : planifie la voiture à côté de la batterie domestique dans les quarts d'heure les moins chers jusqu'à *Prête à*, avec des profils de voiture (nom, capacité utile, pertes apprises au fil du temps), *Batterie au départ*, *Charger jusqu'à* et le choix *10 A à côté de la batterie domestique* ou *16 A, priorité voiture* ; le soleil compte comme gratuit. Résumé, graphique et périodes de charge ; proposition *utiliser la batterie domestique pour la voiture* quand c'est rentable ; avec trop peu de temps, une fenêtre avec 16 A, une heure de fin plus tardive ou *Démarrer quand même*. La voiture, le niveau de départ et l'objectif valent aussi pour Démarrage/arrêt et la proposition de charge. **Pilotage de la batterie pendant la charge de la voiture** : en veille, la consigne passe à la limite de raccordement et le courant de charge max DVCC à 0 A (la batterie ne charge pas et ne se décharge pas dans la voiture), sauf en cas de surplus solaire ; en décharge, l'onduleur est limité à la puissance prévue. **Historique** dans Statistiques : revoir n'importe quel jour avec un calendrier, des totaux et des parties dépliables (batterie domestique, voiture, consommation domestique, soleil, réseau, prix de l'électricité, données batterie et notifications). **Gestion d'énergie > Mode Actif** : une ligne par appareil (batterie domestique, borne de recharge, production solaire), même au repos. **Plan de (dé)charge (direct)** : les prochains quarts d'heure de charge et de décharge, dépliable. **Graphique RESS** : le SoC réel en trait plein sur le temps écoulé. **Prix de l'énergie dans la batterie** : moyenne pondérée de ce qui a été chargé (c'était le prix d'un quart d'heure). **Objectif de charge sans décharge** supprimé. **Clavier** : 2x rapidement flèche droite verrouille le tableau de bord ; **?** à droite de la barre supérieure avec toutes les touches. Statistiques *Demain* restait parfois *occupé* ; corrigé. Numéro de build sur l'écran de connexion (avec le module d'accès 1.2.4) |
| 63 | **Assez pour la maison après la décharge** : le planning continu fixe par cycle le SoC auquel la décharge vers le réseau s'arrête (la limite basse), et le pilotage la respecte désormais (jusqu'au build 62 le pilotage répartissait toute l'énergie au-dessus du *SoC minimum en décharge*, y compris ce que le planificateur avait gardé pour la maison). La consommation domestique pendant la décharge est prise en compte. Nouveau dans Paramètres > 1 : **Marge consommation domestique** (par défaut 10%) et l'interrupteur **Toujours garder assez pour la maison** (par défaut désactivé ; activé = après la décharge toujours assez pour la consommation prévue jusqu'à la prochaine charge, même si l'injection rapporte plus). Affiché dans *Planification (continue)* (p. ex. *23% = 3,9 kWh pour la maison jusqu'à ven 01:15*) et dans l'analyse batterie (*Après la décharge*). **Quarts d'heure de charge** : le planificateur comptait la puissance de charge moins la consommation domestique et moins le rendement, alors que la batterie reçoit toute la puissance de charge (la maison est alimentée par le réseau) ; il prévoyait donc 2 à 4 quarts d'heure de charge de trop, aussi à des heures plus chères. Désormais : toute la puissance de charge, moins seulement si la limite de raccordement moins la consommation domestique est plus serrée ; pas de quart d'heure de charge séparé pour le dernier bout jusqu'à 100%. **Récupération des prix** : les prix de demain seulement à partir de 13:00, chaque heure pleine jusqu'à 21:00 ; ensuite encore une tentative à 06:00 et si nécessaire une à 13:00 (voir [Récupération des prix](#récupération-des-prix)). Plus de tour à 16:30 ni de répétition toutes les 15 minutes. **App** : la liste des comptes est renvoyée à l'app après chaque modification (avant seulement au démarrage de Node-RED) |
| 62 | **Connexion à l'app avec Authenticator avant le code PIN** (avec le module d'accès 1.2.3 et le build d'app 75 ou plus récent) : l'onglet 6.0 transmet le `bewijs` (preuve) du Cerbo à l'app avec `alleenCode` ; le code n'a alors plus besoin d'être valide au moment de saisir le code PIN (5 minutes). Sinon identique au build 61 |
| 61 | **Planning continu** : les cycles ne sont plus planifiés par jour calendaire mais sur une seule ligne de temps de maintenant au dernier prix connu (aujourd'hui et demain), à partir du SoC actuel. Pour chaque quart d'heure, le planificateur choisit charge, décharge ou veille avec le meilleur rendement ; minuit ne joue aucun rôle (la charge peut aller de 23:00 à 06:00, par exemple), la charge et la décharge n'ont pas besoin d'être contiguës (quarts d'heure de veille entre les deux), chaque décharge (partielle) est suivie de la charge la moins chère et chaque charge (partielle) de la décharge la plus chère. Décharge seulement si la marge du cycle atteint au moins l'écart de cycle minimal et au moins 1 kWh. Les prévisions solaires et de consommation sont prises en compte. *Objectif de charge sans décharge* reste : si la batterie ne dépasse pas cet objectif dans les 24 heures et qu'il n'y a pas de décharge, charger dans les quarts d'heure les moins chers entre 00:00 et 09:00. Recalculé toutes les 5 minutes ; le quart d'heure en cours est conservé. **Gestion d'énergie** : *Planification (continue)* avec tous les cycles dans un tableau (Charge, Décharge, Creux, Pointe, Marge, SoC), par cycle sur les écrans étroits. **Graphique RESS** : accolades de cycle au-dessus du graphique et le SoC prévu en pointillé. Corrections : bloc de charge non exécuté parce qu'un bloc de veille d'un autre cycle le chevauchait |
| 60 | **Prévision dans Statistiques** : avec *Aujourd'hui*, l'heure actuelle et les heures à venir sont hachurées et donc une prévision, avec le SoC prévu en pointillé bleu à partir du SoC actuel. Soleil d'après la prévision solaire, consommation = moyenne du même quart d'heure sur les 7 derniers jours, charge/décharge batterie selon le planning RESS plus le surplus ou le déficit. Nouveau bouton **Demain** : toute la journée en prévision, avec le réseau par heure. **ESS** : sous l'estimation du SoC min *Soleil prévu : aujourd'hui encore X kWh · demain Y kWh*. **App** : les statistiques des mesures propres vont à l'app via MQTT (`robosoft/ress/statistieken/kwartieren` et `/dagen`), l'app n'a donc plus besoin des statistiques VRM |
| 59 | **Statistiques sur le Cerbo lui-même** : toutes les 5 secondes, le flow mesure réseau, soleil, batterie, borne de recharge et SoC et enregistre les flux d'énergie par quart d'heure (comme VRM) dans un fichier mensuel sur le Cerbo. La page Statistiques utilise par défaut ces mesures propres, même sans internet ni jeton VRM ; VRM pour les périodes sans mesures propres. **Nouvelle colonne 7. Données** : source (Cerbo ou VRM), *Remonter jusqu'à* (1 mois à illimité, par défaut 1 an), *Stockage maximal* (10 à 100 Mo, par défaut 25 Mo ; au-delà le fichier mensuel le plus ancien est supprimé), le stockage utilisé, prévu et libre, et *Récupérer l'historique depuis VRM*. **Réseau par quart d'heure** (source VRM) : les quarts d'heure sans valeur VRM entre le premier et le dernier quart d'heure terminé sont tracés à 0, donc plus de trous. **ESS** : les interrupteurs Dynamic ESS et Bonus solaire sont devant le nom |
| 58 | **ESS** : animation de batterie plus petite (300 px), le texte à gauche ne glisse plus sous la batterie. **Code Authenticator pas à nouveau dans l'heure** : après un code correct, le Cerbo s'en souvient pour ce navigateur et ce compte ; se déconnecter et se reconnecter ou déverrouiller dans l'heure suivant la dernière activité ne demande que le code PIN. Autre appareil, autre compte ou plus d'1 heure d'inactivité = de nouveau le code. Aussi : les actions dans 5. Accès (comme supprimer un code QR) et la connexion étaient *Refusées* quand le tableau de bord était ouvert via le proxy https du Cerbo (port 1881), Tailscale ou un autre port ; le Cerbo regarde maintenant ce que le navigateur indique lui-même (Sec-Fetch-Site). **Nouvelle colonne 6. API** : la source des prix de l'électricité est configurable (modèle d'URL, format de date, intervalle, clé, champs, unité, détection "pas encore disponible" ; par défaut EnergyZero, exactement le comportement actuel) avec Tester, Enregistrer et Par défaut. Le champ *URL source des prix* passe ici depuis la colonne 4. **Prévision solaire** (Meteoserver, avec votre propre clé) : récupérée toutes les 1 à 6 heures, avec la production prévue par heure d'après l'orientation, l'inclinaison, les Wc et le rendement. Module d'accès 1.2.2 nécessaire sur le Cerbo (1.2.2 : la connexion et les actions d'administration fonctionnent aussi via le proxy https du Cerbo, port 1881, et via Tailscale) |
| 56 | **Rôle Utilisateur** : à côté d'Administrateur et d'Invité ; un utilisateur consulte et commande, mais ne peut pas ouvrir les Paramètres (entrée de menu masquée, le Cerbo refuse les actions). **Demander l'accès** : lien sur l'écran d'accueil (interrupteur *Autoriser les demandes d'accès* dans 5. Accès, désactivé par défaut) avec nom, code PIN deux fois et une explication ; la demande apparaît en haut de la fenêtre Comptes avec Approuver (Invité, Utilisateur ou Administrateur) et Refuser, aussi depuis l'app. **App** : connexion via MQTT (`accounts/inloggen`) avec code PIN et, pour les administrateurs, le code Authenticator, changement de son propre code PIN (`accounts/pincode`), liste des comptes avec demandes et rôles. Module d'accès 1.2.0 nécessaire sur le Cerbo |
| 55 | **Verrouiller et Se déconnecter** : en bas du menu latéral, sous Paramètres, les boutons *Verrouiller* (bleu) et *Se déconnecter* (rouge, avec *Êtes-vous sûr ?* Oui/Non). Verrouillé = seulement le code PIN du même utilisateur, sans choisir de compte ; verrouillé depuis plus d'1 heure = d'abord aussi le code Authenticator. Dans *5. Accès* le choix *Verrouiller automatiquement après* 5, 10, 15, 30 ou 60 minutes ou jamais ; un tableau de bord invisible (ordinateur verrouillé, autre onglet, veille) compte comme aucune activité. Réglage aussi dans l'onglet *0. Toegang*. Module d'accès 1.1.0 nécessaire sur le Cerbo. Graphique RESS : étiquette *Maintenant HH:MM* plus bas, sous le texte en haut à gauche |
| 54 | Liaison app : les kWh par quart d'heure dans le planning pour l'app sont maintenant l'**énergie prévue** (passé d'après le SoC mesuré, décharge d'après le plan de décharge direct ou le SoC prévu par quart d'heure, quarts d'heure de réserve 0, charge à pleine puissance jusqu'au SoC cible, avec le rendement réglé) au lieu de la puissance maximale de l'onduleur × 15 min. La fenêtre *Blocs de charge et de décharge* de l'app affichait donc plus de kWh que la batterie ne peut contenir. Analyse pour l'app : *Pas encore publié* au lieu d'une ligne ARRÊTÉ avec des blancs |
| 53 | **Accès** : connexion avec des comptes (Administrateur ou Invité, max. 10) et code PIN, code Authenticator pour les administrateurs, invités en lecture seule (vérifié sur le Cerbo). Nouvel onglet *0. Toegang* (interrupteur principal, désactivé par défaut) et colonne *5. Accès* dans Paramètres avec les fenêtres Comptes et Authenticator. Ne fonctionne qu'avec le module d'accès sur le Cerbo (dossier `cerbo/`). Paramètres : toujours 4 colonnes visibles, flèches en haut à droite avec les colonnes hors de vue, aussi avec flèche gauche/droite. Gestion des comptes pour l'app via MQTT (`robosoft/ress/accounts/*`). Analyse batterie : *demain : pas encore publié* au lieu d'une ligne rouge ARRÊTÉ avec des blancs |
| 52 | Puissance de la batterie en couleur sur la ligne d'état (rouge sortant de la batterie, vert entrant), *Charge* en vert et *Décharge* en rouge. Prix au quart d'heure pas encore publiés : repli sur les prix horaires, nouvel essai toutes les 15 min jusqu'à 21:00, avec une notification rouge sous le graphique dans RESS. Clavier : flèche gauche/droite fait défiler les cycles (Gestion d'énergie) et les périodes (Statistiques) ; 2x rapidement gauche ouvre/ferme le menu latéral (haut/bas pour choisir, Entrée pour ouvrir, Échap pour fermer). Statistiques : ordre fixe dans la légende et les barres, *SoC* partout. Plan de décharge toujours 5 lignes ; sans plan direct la prochaine décharge prévue |
| 51 | La prévision à côté de la batterie s'affiche maintenant aussi en charge (quand le SoC cible du bloc de charge est atteint) et en décharge (quand le SoC min est atteint) |
| 50 | Menu : *ESS energiebeheer* devient **Gestion d'énergie**, *Planning en tarieven* devient **RESS** ; flèche haut/bas fait défiler les pages. Gestion d'énergie en deux colonnes sans espace vide (à gauche état, planning du jour et en bas le bouton *Recalculer Prix et Blocs Maintenant* ; à droite commandes et analyse batterie). Planning du jour : quarts d'heure passés en gris, le quart d'heure en cours ou suivant en blanc ; Creux, Pointe et Marge sur une ligne dans l'en-tête. Plan de décharge : au plus 5 quarts d'heure à partir de maintenant, avec le SoC au début de chaque quart d'heure (Quart d'heure, SoC, Énergie, Puissance, Prix, colonnes égales). Dernières notifications : 5, avec *Plus ›* pour une fenêtre avec les 25 dernières. Estimation du SoC min avec date et heure (JJ-MM-AAAA HH:MM) et *Mis à jour à* |
| 49 | Nouvelle page *Statistiques* (menu 2), comme dans l'app : Aujourd'hui, Hier, Semaine ou Mois à partir des statistiques VRM, avec totaux, énergie par heure ou par jour et le réseau par quart d'heure ou par jour ; à côté de *Maintenant* la puissance réseau en direct. Animation et état de la batterie comme dans l'app : la charge remplit la barre suivante et s'estompe, la décharge vide ; *Charge* en rouge, *Décharge* en vert, *Inactif* en orange (était *Repos*). En veille seulement à partir de 750 W entrant ou sortant de la batterie |
| 48 | Gestion d'énergie ESS : en veille, à droite de la batterie, une estimation du moment où le SoC min sera atteint (*À cette consommation, le SoC min de 10% est atteint vers 06:00*), recalculée toutes les 5 minutes. Texte analyse batterie : *Aucun plan de décharge actif (démarre après le bloc de charge)*. L'emplacement par défaut est maintenant Groningue (Grote Markt) ; enregistrez votre propre emplacement dans Paramètres > 3. Explications obsolètes (*Fusionné depuis…*, anciens numéros de flow) retirées des flows |
| 47 | Planning : si la décharge avec un bloc de charge jusqu'au SoC max n'est pas rentable, le bloc de charge est raccourci jusqu'à ce qu'il le soit (objectif de charge plus bas, p. ex. 88% ; nombre de quarts d'heure de décharge adapté à l'énergie chargée). Pilotage de décharge en direct à partir de la fin du bloc de charge, recalculé toutes les 5 minutes ; l'énergie supplémentaire (soleil) va aux *quarts d'heure de réserve*. Lignes creux-pic aussi en charge seule |
| 46 | Graphique *Planning en tarieven* : en haut à gauche l'*écart creux-pic minimal requis* ; par cycle deux lignes grises en pointillé du quart d'heure de charge le moins cher au quart d'heure de décharge le plus cher, avec l'écart creux-pic (vert = assez pour un cycle, rouge = trop peu) |
| 45 | Gestion d'énergie ESS : l'arc de SoC est remplacé par l'animation de batterie de l'app (charge/décharge clignotent), avec *SoC* et *Capacité* à gauche. Les boutons affichent la durée réglée. JK-BMS : *Santé (SoH)*, ID produit et numéro de série ajoutés, texte JK-BMS dans Aperçu et *Toutes les valeurs reçues* supprimés. Bloc de charge sans décharge : période contiguë la moins chère dans les 9 premières heures de la journée (avant : autour du quart d'heure le moins cher, parfois tard le soir) |
| 44 | Paramètres réorganisés : unités à droite dans les champs, *Consigne réseau* (lecture seule) à côté de charge/décharge max, TVA à côté de Taxe énergie, *Quarts d'heure de charge max* en colonne 2. *Consommation de nuit* et *Mode manuel : durée* réglables. Nouveau : *Objectif de charge sans décharge* (par défaut 50%). Sans planning de décharge, la batterie charge quand même chaque jour, jusqu'à cet objectif ; ensuite veille jusqu'à la prochaine session de charge. Décharge avec soleil : la puissance solaire s'ajoute à la puissance batterie prévue. *Quarts d'heure de décharge max* 0 = pas de limite |
| 42–43 | Un bloc de charge chaque jour, même quand la décharge n'est pas rentable (jusqu'à 50%) ; intégré dans le build 44 |
| 41 | Liaison app : texte de recharge complémentaire dans l'état, consommation de nuit et CVL dans les paramètres pour l'app |
| 40 | Charge limitée via le **courant de charge max DVCC** (le Cerbo ignore *MaxChargePower* quand DVCC est actif). Page JK-BMS compacte pour le bus CAN |
| 39 | Correctif charge ; la consommation de nuit affiche *-* tant qu'il n'y a pas de mesure |
| 38 | Limites d'onduleur, recharge complémentaire jusqu'à la CVL avec durée auto-apprise, mesure de la consommation de nuit, page JK-BMS complète |

## Sommaire

- [Le tableau de bord en un coup d'œil](#le-tableau-de-bord-en-un-coup-dœil)
- [Ce dont vous avez besoin](#ce-dont-vous-avez-besoin)
- [Consommation de données](#consommation-de-données)
- [1. Gestion d'énergie](#1-gestion-dénergie)
- [2. Statistiques](#2-statistiques)
- [3. RESS](#3-ress)
- [4. Borne de recharge](#4-borne-de-recharge)
- [5. JK-BMS](#5-jk-bms)
- [6. Paramètres](#6-paramètres)
- [7. Accès](#7-accès)
- [En coulisses : comment RESS calcule](#en-coulisses--comment-ress-calcule)
- [Sécurité et fail-safes](#sécurité-et-fail-safes)
- [Dossiers, onglets et importation](#dossiers-onglets-et-importation)

---

## Le tableau de bord en un coup d'œil

Le tableau de bord se trouve à `https://<cerbo>:1881/dashboard` (les chemins ci-dessous en découlent) et possède un menu latéral avec ces pages :

| # | Entrée de menu | Chemin | Rôle |
| --- | --- | --- | --- |
| 1 | Gestion d'énergie | `/ess` | État en direct de la batterie, des onduleurs et du réseau ; commandes (DESS, bonus solaire, modes manuels) ; planification (continue) ; analyse batterie |
| 2 | Statistiques | `/statistieken` | Énergie et réseau par heure, jour ou quart d'heure (Hier, Aujourd'hui, Demain, Semaine, Mois), avec totaux, la prévision et la puissance réseau en direct ; *Historique* : revoir n'importe quel jour avec les coûts par partie |
| 3 | RESS | `/tijdlijn` | Graphique des prix au quart d'heure de deux jours avec les blocs de charge, de décharge et de veille prévus |
| 4 | Borne de recharge | `/laadpaal` | État et commande de la borne de recharge, minuterie, coûts par quart d'heure, proposition de charge et recharge intelligente |
| 5 | JK-BMS | `/jkbms` | Toutes les données du JK BMS : cellules, limites, alarmes et historique |
| 6 | Santé de la batterie | `/accugezondheid` | Santé et capacité de la batterie domestique, session d'apprentissage, historique |
| 7 | Paramètres | `/instellingen` | Neuf colonnes : puissance et SoC, marges de cycle et tarifs, emplacement et VRM, batterie et sécurité, accès, API, données, actualisation, appareils externes |

![Menu latéral](docs/readme/0-zijmenu.png)

En bas du menu latéral :

- **Langue** : Nederlands, English, Deutsch, Français ou Español (onglet 5.0). Le choix s'applique immédiatement à toutes les pages,
  y compris les textes que les flows créent eux-mêmes (comme le mode actif).
- **Ligne de build** : `Pre-release 1.0.0 · Build N · Release JJ-MM-AAAA` et `RoboSoftNL 2026 ©`. Le numéro de build et la date sont mis à jour
  automatiquement à chaque build des flows par `tools/alle-flows.py`. Le nom de version se trouve dans `tools/versie.txt`.

**Clavier** (pas dans les champs de saisie, listes déroulantes et fenêtres) :

| Touche | Action |
| --- | --- |
| Flèche bas / haut | page suivante / précédente du menu |
| Flèche droite / gauche | Gestion d'énergie : cycle suivant / précédent (aujourd'hui et demain ensemble) ; Statistiques : période suivante / précédente, aussi dans Historique ; Paramètres : faire défiler les colonnes |
| 2x flèche gauche, maintenir le second appui une demi-seconde | ouvrir ou fermer le menu latéral |
| 2x flèche droite, maintenir le second appui une demi-seconde | verrouiller le tableau de bord, comme le bouton du menu latéral (seulement avec Accès activé et connecté) |
| Dans le *Journal* : gauche / droite, haut / bas, Échap | choisir un autre type de lignes, parcourir les lignes, fermer |
| Menu latéral ouvert : haut / bas, Entrée, Échap | choisir la page (cadre bleu), ouvrir et fermer le menu, fermer le menu |

**Guide.** Le point d'interrogation **?** à droite de la barre supérieure (ou la touche `?`) ouvre le guide dans un panneau à côté de la page ; Échap le ferme.
Il y a quatre onglets : *Cette page* (cliquez sur une partie et elle est encadrée à l'écran), *Comment faire* (guides par étapes ;
*Me guider pas à pas* va de page en page), *Messages* et *Touches*. La recherche porte sur tout. Dans Paramètres, chaque champ a son
propre **?** avec une explication, *Actuel*, *Par défaut* et *Autorisé*. Sur un écran étroit, le panneau remplit tout l'écran et l'explication
d'une partie montrée se trouve en bas. Le rôle Utilisateur ne voit rien sur Paramètres.

![Guide à côté de la page](docs/readme/0b-handleiding.png)

Une page longue défile avec Page préc./Page suiv., la souris ou la molette. Les cycles d'aujourd'hui et de demain avancent ensemble ;
un jour qui ne peut pas aller plus loin reste en place et ne bouge à nouveau que lorsque l'autre jour est au même cycle.

La page ouverte s'actualise d'elle-même (par défaut toutes les 5 ou 15 secondes, réglable dans [6.7 Actualisation](#67-actualisation)). Pour garder le tableau de bord calme, une partie n'est renvoyée au
navigateur que si son contenu a changé, et sinon une fois par minute.

---

## Ce dont vous avez besoin

Sans les quatre premières lignes, le tableau de bord ne fonctionne pas. Le reste n'est nécessaire que pour la partie indiquée.

| Ajout | Nécessaire pour | Où |
| --- | --- | --- |
| Victron GX (Cerbo GX) avec **Venus OS Large** et Node-RED activé | tout | Remote Console > Venus OS Large. Node-RED 3.0.2 ou plus récent |
| Paquet Node-RED **`@victronenergy/node-red-contrib-victron`** (1.7.29 ou plus récent) | mesurer et commander les onduleurs, la batterie et le réseau | inclus dans Venus OS Large |
| Paquet Node-RED **`@flowfuse/node-red-dashboard`** (1.39.0 ou plus récent), aussi appelé Dashboard 2.0 | tous les écrans | Node-RED > menu > *Manage palette* > *Install*, s'il n'y est pas encore. L'ancien `node-red-dashboard` est autre chose |
| Connexion internet | prix de l'électricité d'EnergyZero (sans compte) | fonctionne tout seul |
| Identifiant de site VRM et jeton | plan de vente vers VRM, statistiques de VRM | Paramètres > 3, voir [6.3](#63-emplacement-et-vrm) |
| **MQTT** activé sur le GX | Borne de recharge, JK-BMS, Santé de la batterie (graphique des onduleurs) et l'application | GX : Paramètres > Services > MQTT |
| Clé Meteoserver (gratuite) | prévision solaire, solaire prévu et solaire dans la planification | meteoserver.nl, puis Paramètres > 6, voir [6.5](#65-api) |
| Victron EV Charging Station | Borne de recharge et Recharge intelligente | reliée au GX |
| JK-BMS par bus CAN ou **dbus-serialbattery** (USB/série) | JK-BMS et Santé de la batterie | voir [5. JK-BMS](#5-jk-bms) |
| **Module d'accès** (`ress-toegang.js` et `ress-toegang-qrcode.js`) | connexion avec comptes, code PIN et Authenticator | voir [INSTALL.fr.md](INSTALL.fr.md#6-module-daccès-connexion-facultatif) |
| **Tailscale** sur le GX (facultatif, pas de Victron) | tableau de bord et application en déplacement, sans ouvrir de ports sur votre routeur | [TailscaleGX](https://github.com/kwindrem/TailscaleGX), à installer avec [SetupHelper](https://github.com/kwindrem/SetupHelper), voir [INSTALL.fr.md](INSTALL.fr.md#9-en-déplacement-via-un-vpn-facultatif) |

Le paquet `victron-vrm-api` n'est pas nécessaire : RESS récupère lui-même les données de VRM.

## Consommation de données

Mesurée dans la démo du build 68 avec des données d'exemple, sans compression ; votre installation peut différer.

**Internet, en permanence (même si personne ne regarde) : moins d'environ 0,5 Mo par jour.**

| Service | Fréquence | Consommation |
| --- | --- | --- |
| Prix de l'électricité (EnergyZero) | demain dès 13:00 chaque heure jusqu'à leur arrivée ; aujourd'hui seulement s'ils manquent | 47 ko par jour de prix, en général 0,05 à 0,15 Mo par jour |
| Prévision solaire (Meteoserver) | toutes les 2 heures, réglable de 1 à 6 heures | estimée à 0,25 Mo par jour au plus |
| Plan de vente vers VRM | chaque nuit et après une modification | quelques ko par jour |
| Statistiques de VRM | seulement avec VRM comme source, ou en récupérant l'historique de VRM | non mesurée |

Ce que Venus OS envoie lui-même à VRM ne fait pas partie de RESS et n'est pas compté.

**Tableau de bord ouvert : environ 4 à 12 Mo par heure et par écran**, selon la page. À la maison, cela passe par votre propre réseau ; en déplacement, par VPN ou VRM, cela compte
aussi comme données mobiles. La première ouverture coûte environ 6 Mo de plus, que le navigateur garde généralement ensuite. Par défaut, seule la page
ouverte reçoit de nouvelles données ; un onglet masqué ou un téléphone verrouillé ne reçoit rien. Si vous désactivez *Actualiser seulement la page ouverte*, toutes les
pages sont actualisées et il faut compter environ 26 à 38 Mo par heure. Le rythme et le total du jour prévu se trouvent dans [6.7 Actualisation](#67-actualisation).

| Page | Par défaut toutes les | Par heure quand cette page est ouverte |
| --- | --- | --- |
| Borne de recharge | 5 s | 4 à 10 Mo, jusqu'à environ 15 Mo en recharge intelligente |
| Gestion d'énergie | 5 s, analyse de la batterie 15 s | 5 à 9 Mo |
| RESS | 15 s | 6 à 9 Mo |
| Santé de la batterie | 5 s | 3 à 7 Mo |
| JK-BMS | 5 s | 3 Mo |
| Statistiques et Paramètres | 5 à 10 s | moins de 1 Mo |

**Application ouverte et connectée au Cerbo : environ 1 à 5 Mo par heure** de données RESS, selon la page ; avec une application antérieure au build 69 environ 2 Mo. Les données propres à Victron s'y ajoutent.

---

## 1. Gestion d'énergie

![Gestion d'énergie](docs/readme/1-energiebeheer.png)

La page d'accueil, en deux colonnes. À gauche le cadre **État Actuel et Batterie** avec la **Planification (continue)** en dessous
et le bouton **Recalculer Prix et Blocs Maintenant** en bas ; à droite **Commandes et Interrupteurs** avec
l'**Analyse Batterie et Plan de (Dé)charge (direct)** en dessous.

### 1.1 État actuel et batterie

**Batterie.** Au milieu du cadre se trouve la même batterie que dans l'app : 20 barres pour l'état de charge (`/Dc/Battery/Soc`
du GX, 5% par barre), rouge jusqu'à 25%, orange jusqu'à 50%, vert au-delà. En charge (puissance batterie au-dessus de 50 W), la barre suivante
se remplit sans cesse de gauche à droite ; en décharge (en dessous de −50 W), la barre du haut se vide. À gauche figurent *SoC* (par exemple
*62,4%*) et *Capacité*, le contenu en kWh, par exemple *18,0 sur 28,9 kWh* :

> contenu (kWh) = SoC / 100 × capacité batterie mesurée

Cela n'apparaît qu'avec une mesure de capacité valide des dernières 48 heures (voir
[Capacité effective de la batterie](#capacité-effective-de-la-batterie)) et une capacité batterie renseignée. Sinon seul le SoC est affiché.

**État de la batterie** (en-tête sous l'indicateur) et l'animation, comme dans l'app. Le sens suit ce que fait RESS ; seulement
quand RESS est en veille ou que DESS est actif, la puissance batterie mesurée `/Dc/Battery/Power` compte :

| Situation | État | Couleur | Animation |
| --- | --- | --- | --- |
| RESS charge (aussi manuellement), ou la puissance batterie est ≥ 750 W en veille / ≥ 5 W avec DESS | Charge | vert | la barre suivante est brièvement vide, se remplit de gauche à droite, reste pleine un instant et s'estompe (1,2 s) |
| RESS décharge (aussi manuellement), ou la puissance batterie est ≤ −750 W en veille / ≤ −5 W avec DESS | Décharge | rouge | la barre du haut se vide de droite à gauche et reste vide un instant (1,2 s) |
| entre les deux | Inactif | orange | aucune |
| pas de valeur | Inconnu | gris | aucune |

La limite de 750 W en veille fait que la batterie ne compte comme en charge ou en décharge que lorsque la consommation domestique ou le soleil
déplace vraiment beaucoup d'énergie.

À droite figure la puissance en W (sans signe), en couleur dans tous les états : **rouge** quand la puissance sort de la batterie, **vert** quand elle y entre (sans couleur en dessous de 5 W).

**Prévision à côté de la batterie.** À droite de la batterie, quand RESS pilote, une estimation du moment où l'objectif est atteint, avec
*Mis à jour à 15:20* en dessous :

| Mode | Objectif | Exemple |
| --- | --- | --- |
| Veille | SoC min à ce moment | *À cette consommation, le SoC min de 10% est atteint vers 19-12-2026 06:00* |
| Décharge | SoC minimum en décharge | *À ce rythme de décharge, le SoC min de 35% est atteint vers 18-12-2026 16:20* |
| Charge | SoC cible du bloc de charge ; en charge manuelle le SoC maximum en charge | *À ce rythme de charge, 94% est atteint vers 19-12-2026 04:10* |

Le flow prend la puissance batterie moyenne des 5 dernières minutes :

> temps jusqu'à l'objectif = |SoC − SoC cible| / 100 × capacité batterie / puissance batterie moyenne

La capacité batterie est la capacité mesurée des dernières 48 heures, sinon celle réglée. Dans un autre mode, la mesure
recommence : après 1 minute il y a une première estimation, ensuite elle est renouvelée toutes les 5 minutes. En décharge prévue, RESS s'arrête
à la fin des quarts d'heure de décharge, donc parfois plus tôt que l'heure estimée.

**Soleil prévu.** En dessous, séparée par une ligne, la production solaire prévue d'après la prévision solaire (Paramètres > 6. API),
en orange : *Soleil prévu : aujourd'hui encore 4,8 kWh · demain 6,4 kWh*. *Aujourd'hui encore* est la somme des heures restantes d'aujourd'hui.

Le cadre reste vide avec DESS, pendant la recharge complémentaire (l'objectif est alors une tension), quand la batterie va dans le mauvais sens ou avec
moins de 50 W, quand l'objectif est déjà atteint ou quand la capacité batterie n'est pas renseignée.

**Lignes du tableau :**

| Ligne | Contenu | Source |
| --- | --- | --- |
| Batterie | tension (V) · courant (A) · température (°C) | `/Dc/Battery/Voltage`, `/Current`, `/Temperature` |
| Onduleurs | état du système et puissance (*charge*, *fourniture* ou *repos* avec W) | `/SystemState/State`, `/Dc/Vebus/Power` |
| Réseau | somme de L1 + L2 + L3 en W avec *achat* ou *injection* (injection en vert) | `/Ac/Grid/L1..L3/Power` |
| Mode Actif | une ligne par appareil, même au repos (à partir du build 64) : **Batterie domestique** (*Charge*, *Décharge*, *Veille* ou *Veille, charge/fournit … W* à partir de 750 W) avec le texte du mode en dessous ; **Borne de recharge** (*Charge … W*, *Charge … W au soleil*, *Prévu 01:30 – 05:57*, *En attente de la voiture*, *Aucune voiture branchée*) avec profil, SoC de-à, prête vers et kWh restants, et d'où vient la puissance ; **Production solaire** (*Fournit … W* à partir de 50 W, *Pas de production*, *Inconnu* avec une mesure de plus de 2 minutes) avec la répartition (d'abord la maison, puis la voiture, puis la batterie domestique, le reste au réseau ; calculé) et la prévision. Couleur à gauche : vert charge, rouge décharge, jaune fourniture, bleu prévu, gris repos. Un appareil absent n'a pas de ligne. Le texte du mode est par exemple `LADEN [NACHT] (00:00-04:45) \| 6000W \| MinSoC: 10% \| accu max 6000W, net tot 13750W` ou `NALADEN tot 57,00 V (12/60 min, nu 56,80 V)` (traduit à l'écran) ; avec DESS actif, *VRM Dynamic ESS (Automatique)*. En veille, il indique aussi quand commence la prochaine charge ou décharge, par exemple *Prochain : charge à 02:30 (demain)*. | onglet 2.0 |
| Consigne Réseau et SoC Min | la consigne et le SoC minimum qui partent maintenant vers le GX (en charge la consigne est à la limite de raccordement, voir [Charge et décharge via les limites de l'onduleur](#charge-et-décharge-via-les-limites-de-londuleur)) ; avec DESS *Géré par VRM DESS* | onglet 2.0 |
| Heures Solaires et Bonus Solaire | lever – coucher du soleil (arrondis au quart d'heure) et si le bonus solaire est actif | onglet 1.0 |

Les valeurs en direct ne s'affichent que si elles sont arrivées dans les 2 dernières minutes ; sinon "-" s'affiche.
Si l'état du système est *Erreur VE.Bus*, la ligne Onduleurs devient rouge.

L'état du système est traduit : Arrêt, Basse puissance, Erreur VE.Bus, Charge bulk, Absorption, Floating, Stockage, Égalisation,
Passthru, Onduleur, Assistance, Maintenance batterie, Contrôle externe (ESS), Décharge, Maintenance, Recharge, Charge planifiée.

### 1.2 Commandes et interrupteurs

| Commande | Ce qui se passe |
| --- | --- |
| **Dynamic ESS** (interrupteur) | *Activé* = VRM Dynamic ESS pilote (DESS Mode 1). *Désactivé* = RESS pilote avec ses propres blocs d'un quart d'heure (DESS Mode 0). Voir [Basculer entre DESS et RESS](#basculer-entre-dess-et-ress). |
| **Bonus solaire** (interrupteur) | Utilise la formule avec bonus solaire pour le prix de vente entre le lever et le coucher du soleil. Le planning de vente vers VRM et les prix sont recalculés immédiatement. |
| **Charge Manuelle** | Charge avec la puissance de charge du moment (jour ou nuit), indépendamment du planning. |
| **Décharge Manuelle** | Décharge avec la puissance de décharge du moment, jusqu'au SoC minimum en décharge. |
| **Veille Manuelle** | Garde la batterie en veille (consigne de veille, MinSoC de veille). |
| **Arrêter Manuel** | Termine le mode manuel. Le planning (ou DESS) reprend la main. |
| **+15 min Prolonger / −15 min Raccourcir** | Déplace la fin du mode manuel. Le pas est réglable (par défaut 15 min). |

Les boutons affichent la durée réglée, par exemple *Charge Manuelle (60 min)* ; après une modification dans Paramètres sous 15 secondes.
Le bouton du mode actif devient **vert**, les autres **bleus**. Sans mode manuel, *Arrêter Manuel* est vert.
Les couleurs sont mises à jour toutes les 5 secondes.

**Règles du mode manuel** (gérées centralement dans l'onglet 1.0) :

- La durée est *Mode manuel : durée* de Paramètres > 4 (par défaut **60 minutes**), toujours entre la durée minimale et maximale (par défaut 15 et 240 minutes).
- Prolonger est possible jusqu'à *maintenant + durée maximale*. Raccourcir à 0 min termine le mode.
- Si DESS était actif au départ, DESS est temporairement désactivé et **automatiquement réactivé** quand le mode expire
  ou est arrêté. Si vous passez entre charge, décharge et veille, l'état DESS d'origine est mémorisé.
- Si vous activez ou désactivez DESS vous-même, le mode manuel se termine sans rétablir DESS.
- **La charge manuelle s'arrête définitivement** dès que le SoC atteint le *SoC maximum en charge* (s'il est inférieur à 100%).
- **La décharge manuelle** s'arrête (veille) au *SoC minimum en décharge*, et aussi quand le SoC est inconnu, périmé ou figé.
- Toutes les 15 secondes, le flow vérifie si le mode a expiré.

### 1.3 Planification (continue)

Tous les **cycles** prévus de maintenant au dernier prix connu (aujourd'hui et, à partir d'environ 13:00, demain), même quand un cycle passe
minuit. Un cycle est une charge suivie d'une décharge ; un cycle sans charge décharge de l'énergie déjà dans la batterie,
un cycle sans décharge est *charge uniquement*. En haut : jusqu'à quand les prix sont connus, le SoC lors de la planification et l'heure du calcul.

**Assez pour la maison (à partir du build 69).** RESS garde toujours assez dans la batterie pour la maison jusqu'à la charge suivante et regarde pour cela 48 heures à l'avance. Pour les heures après le dernier
prix connu, il calcule avec le prix moyen de la même heure sur les 7 derniers jours. Sous le titre figure alors *Ensuite, provisoire : charge …*. Dès que les nouveaux
prix sont là, RESS replanifie. La décharge vers le réseau ne se fait que sur des prix réels.

| Colonne | Signification |
| --- | --- |
| # | numéro du cycle ; celui en cours ou le suivant a une barre blanche, les passés sont gris |
| Charge (bleu) | du premier au dernier quart d'heure de charge, p. ex. *mar 22-12 23:30 – mer 23-12 05:30*, avec le nombre de quarts d'heure (*avec quarts d'heure de veille* s'il n'y a pas de charge entre les deux) |
| Décharge (vert) | du premier au dernier quart d'heure de décharge, avec le nombre de quarts d'heure |
| Creux | prix d'achat moyen des quarts d'heure de charge |
| Pointe | prix de vente net moyen des quarts d'heure de décharge |
| Marge | pointe − creux (sans charge : pointe − le prix de l'énergie dans la batterie) |
| SoC | SoC au début → après la charge → après la décharge |

Sur un écran étroit (téléphone), un seul cycle est affiché à la fois, avec les flèches (*Cycle 1 sur 3*) ou flèche gauche/droite du
clavier pour défiler. Les quarts d'heure de charge et de décharge y sont listés en heures (*mar 23:30-00:00, mer 01:15-02:30, …*) :
les passés en gris, celui en cours en blanc gras.

Sous la planification, en bas du cadre, se trouve le bouton **Recalculer Prix et Blocs Maintenant**. Une fenêtre montre que RESS travaille, puis le résultat : combien de prix sont disponibles et quand
ont lieu la prochaine charge et la prochaine décharge, ou pourquoi cela a échoué. Elle se ferme toute seule après 8 secondes.

Quand un mode manuel est actif, une barre apparaît en haut (bleue pour la charge, verte pour la décharge, orange pour
la veille) avec l'heure de fin et les minutes restantes. Les quarts d'heure d'aujourd'hui qui tombent dans cette fenêtre reçoivent
**(ajusté)** après l'heure.

Sans cycles rentables, il est écrit *Aucun cycle rentable ; la batterie est en veille*.

### 1.4 Analyse batterie et plan de (dé)charge (direct)

Un panneau de contrôle mis à jour toutes les 15 secondes.

| Ligne | Contenu | Couleur |
| --- | --- | --- |
| Lecture SoC | *OK : 62,4%* ; *Périmé* si aucune valeur n'est arrivée depuis 60 s ; *Figé à x% : décharge en pause* ; *Inconnu* | vert ou rouge |
| Capacité batterie | capacité mesurée, capacité réglée, dernière mesure (en charge ou en décharge) et il y a combien de temps | orange si la capacité mesurée est inférieure à 90% de celle réglée |
| Dernier bloc de charge | SoC à la fin du dernier bloc de charge par rapport au SoC calculé, avec l'écart | orange à 3% ou plus trop bas |
| Récupération des prix | par jour *OK* avec heure et nombre de quarts d'heure (par exemple 96/96), *OK (prix horaires, prochaine tentative hh:mm)*, *pas encore publié*, *récupéré à partir de 13:00*, ou *ERREUR* avec la tentative x/9 et l'heure de la prochaine tentative, ou *ARRÊTÉ* | rouge en cas d'erreur |
| Après la décharge | la limite basse du prochain cycle avec décharge, par exemple *23% (3,9 kWh de consommation domestique jusqu'à 01:15, puis charge)* (à partir du build 63) | |

**Plan de (dé)charge (direct)** (à partir du build 64 ; jusqu'au build 63 seulement le plan de décharge). L'en-tête indique par cycle quand il a été calculé,
à quel SoC, la décharge et où elle s'arrête, et combien d'énergie est disponible et prévue (avec déficit ou surplus). En dessous les
**5 prochains quarts d'heure** avec charge ou décharge, à partir du quart d'heure en cours : **Quart d'heure**, **Mode** (charge bleu, décharge orange, veille gris), **Prix**,
**Puissance** et **SoC** (SoC prévu au début du quart d'heure). La décharge utilise la répartition en direct (voir [Pilotage de décharge en direct](#pilotage-de-décharge-en-direct)),
la charge et le reste le planning continu. Chaque quart d'heure de veille entre les deux a sa propre ligne.
*Afficher tous les quarts d'heure (n)* déplie toute la liste, *Afficher moins* la replie. Sans charge ni décharge prévue :
*Aucun plan de décharge actif* avec des tirets.

**Dernières notifications.** Les cinq notifications les plus récentes de tous les flows ; **Plus ›** ouvre une fenêtre avec les 25 dernières
(les plus récentes d'abord), comme dans l'app (erreurs en rouge, avertissements en orange), par exemple une
récupération de prix échouée, un bloc de charge qui n'a pas atteint le plein ou une mise à jour VRM échouée. La même notification n'est pas répétée
dans les 10 minutes ; au plus 50 notifications sont conservées.

---

## 2. Statistiques

![Statistiques](docs/readme/2-statistieken.png)

Les mêmes statistiques que dans l'app. **Source** (choix dans [7. Données](#66-données)) : par défaut les **mesures propres
du Cerbo** ; avec la source VRM (ou pour une période sans mesures propres) l'**API VRM** avec l'ID de site VRM et le jeton de
Paramètres > 3 (voir [Emplacement et VRM](#63-emplacement-et-vrm)). La source utilisée est indiquée en bas.
Les boutons de période et la date de *Historique* restent en haut quand vous faites défiler la page (à partir du build 77).

**Mesures propres.** Toutes les 5 secondes, le flow (onglet 3.0, groupe 3.1) lit la puissance réseau (L1+L2+L3), la puissance solaire,
la puissance batterie (`/Dc/Battery/Power`), la borne de recharge et le SoC. La consommation est réseau + soleil − batterie. L'énergie est
additionnée par quart d'heure et répartie comme VRM : le soleil d'abord vers la consommation, puis vers la batterie, le reste au réseau ; la décharge batterie
d'abord vers la consommation, le reste au réseau ; l'achat réseau d'abord vers la consommation, le reste vers la batterie. Chaque quart d'heure
terminé va dans le fichier mensuel `/data/home/nodered/.node-red/ress-statistieken/AAAA-MM.json` (environ 50 octets par quart d'heure,
environ 140 ko par mois). Après un redémarrage, les fichiers sont relus ; seules manquent les minutes où Node-RED ne tournait pas.

**Période.** En haut, choisissez *Hier*, *Aujourd'hui*, *Demain*, *Semaine* (les 7 derniers jours), *Mois* (les 30 derniers jours) ou *Historique*, aussi avec flèche gauche/droite. *Demain* est gris tant que les prix de demain ne sont pas connus ; un clic indique quand ils arrivent. À minuit, la page passe toute seule au nouveau jour ; dans *Historique*, la date choisie reste affichée.

![Historique](docs/readme/2b-history.png)

**Historique** (à partir du build 64) : revoir un jour à partir des mesures propres. ‹ › recule ou avance d'un jour ; la date ouvre un
calendrier avec le montant par jour (vert reçu, − payé, gris pas de données). En haut quatre totaux : *Payé au réseau*, *Reçu du réseau*,
*Coût du jour* et *Gain grâce au soleil et à la batterie* (par rapport à tout depuis le réseau). En dessous des parties dépliables (*Tout déplier / Tout replier* ; à partir du build 74, tout est replié à l'ouverture),
chacune avec une barre gris foncé contenant les chiffres principaux : **Batterie domestique** (chargé et déchargé, coût et revenu, usure, résultat, graphiques charge/décharge
et SoC, sessions), **Voiture** (depuis le réseau, le soleil et la batterie domestique, sessions de charge avec voiture et batterie de-à issues de la recharge intelligente), **Consommation domestique** (par heure, nuit, quart d'heure
le plus élevé, 7 jours précédents), **Soleil** (où il est allé, prévision et réalisé), **Réseau** (par heure), **Prix de l'électricité** (par quart d'heure, avec ce que la batterie a fait)
et **Données batterie et notifications** (tension de cellule la plus basse et la plus haute, température, durée charge/décharge/veille, notifications de ce jour).

**Puissance pendant la charge** (à partir du build 75). Ouvrez une session de charge sous *Voiture* pour voir la puissance mesurée toutes les 10 secondes, avec le courant réglé en pointillé et la charge prolongée après 100 % dans sa propre couleur.
Pointez ou touchez le graphique pour lire les valeurs. RESS mesure toutes les 10 secondes et garde cela d'abord en mémoire ; toutes les 15 minutes, tout est écrit en une fois dans `ress-statistieken/laden_AAAA-MM.jsonl`, il y a donc peu d'écritures.
En cas de coupure de courant, vous perdez au plus ces 15 minutes. Les fichiers sont conservés aussi longtemps que les autres mesures (Paramètres > 7). Les sessions antérieures au build 75 affichent des moyennes par quart d'heure.
La maison et la voiture se partagent réseau, soleil et batterie au prorata ; le soleil est gratuit, l'énergie de la batterie coûte ce que sa charge a coûté. Les prix par quart d'heure, la tension de cellule,
la température et les notifications sont enregistrés à partir du build 64 (fichier annuel `ress-statistieken/dagen_AAAA.json`) ; les jours plus anciens n'affichent que des kWh.

**Prévision** (Aujourd'hui et Demain). Les barres hachurées sont une prévision, les barres pleines sont mesurées. Avec *Aujourd'hui*, l'heure
actuelle (partie mesurée plus la prévision pour le reste de l'heure) et les heures à venir sont hachurées ; avec *Demain* toute la journée,
et alors les totaux et le réseau (par heure, en pointillé) sont aussi des prévisions. Le SoC prévu est une ligne bleue en pointillé qui part
du SoC actuel. Le flow calcule par quart d'heure de maintenant à la fin de demain :

| Partie | Prévision |
| --- | --- |
| Soleil | d'après la prévision solaire (Paramètres > 6. API) |
| Consommation | moyenne du même quart d'heure sur les 7 derniers jours (mesures propres, sans borne de recharge) |
| Charge batterie | dans un bloc de charge prévu : consigne de charge + soleil − consommation, jusqu'au SoC cible du bloc |
| Décharge batterie | dans un quart d'heure de décharge prévu : ce qui dépasse le *SoC minimum en décharge*, réparti sur les quarts d'heure de décharge restants |
| Veille | soleil − consommation (+ consigne de veille) entrant ou sortant de la batterie, entre le *SoC minimum en veille* et 100% |
| Borne de recharge (à partir du build 74) | une planification démarrée (Marche/arrêt, Arrêter ou recharge intelligente) : ce que la voiture va encore charger, avec le coût prévu dans la tuile *Borne de recharge*. Avec Arrêter sans *Voiture et objectif*, RESS calcule jusqu'à l'heure d'arrêt ; si la voiture est pleine plus tôt, ce sera moins |

La capacité est la capacité mesurée (si récente) ou celle réglée. Si le planning de demain n'est pas encore connu (prix
généralement après 13:00), Demain ne calcule qu'avec la veille ; c'est indiqué en bas de la page. Si les prix sont connus mais que l'écart de prix est trop faible pour un cycle, c'est indiqué aussi.

**Totaux** sur la période choisie, en deux groupes : *Soutirage réseau* (rouge) et *Injection* (vert), et à côté *Consommation*,
*Batterie chargée*, *Batterie déchargée*, *Borne de recharge* et *Solaire*.

**Montants** (à partir du build 73, avec les mesures propres du Cerbo). Sous les kWh, chaque tuile indique ce que cela a coûté ou rapporté, et en dessous le prix moyen pondéré par kWh. Il y a deux groupes :

| Groupe | Tuile | Ce que signifie le montant |
| --- | --- | --- |
| **Réellement payé et reçu** | Soutirage réseau | ce que vous avez payé au réseau : chaque quart d'heure au prix d'achat de ce quart d'heure |
| | Injection | ce que vous avez reçu du réseau, au prix de vente. Le solde des deux figure en haut à droite |
| **Répartition sur votre installation** | Consommation | ce que la maison a coûté : courant du réseau au prix d'achat, de la batterie au prix de charge moyen, soleil gratuit |
| | Batterie chargée | ce que la charge depuis le réseau a coûté ; le soleil est gratuit |
| | Batterie déchargée | la valeur : vendu au réseau, ou achat évité. Sans déduire les coûts de charge ni l'usure |
| | Borne de recharge | ce que la voiture a coûté, calculé comme pour la maison |
| | Solaire | la valeur : achat évité plus vente. Le soleil parti vers la batterie ne compte qu'à la décharge |

Le second groupe est un calcul et recoupe le premier : n'ajoutez donc pas ces montants au réseau. Les règles sont celles de l'*Historique*. Les coûts fixes ne sont pas compris.
Si aucun prix n'est conservé pour un jour, la page indique sur combien de jours porte le montant. RESS récupère une seule fois les prix des jours antérieurs au build 64 et les convertit avec vos formules actuelles. Avec la source VRM, vous ne voyez que les kWh. Pour *Demain*, les montants sont une prévision.

**Énergie par heure** (Hier, Aujourd'hui) ou **par jour** (Semaine, Mois) : par période des barres côte à côte dans l'ordre de la légende :
consommation (violet), charge batterie (rouge), décharge batterie (vert), borne de recharge (jaune) et soleil (orange), avec l'état de charge de la batterie en ligne
bleue sur l'axe de droite (0–100%). Avec Semaine et Mois, l'énergie est le total journalier et le SoC la moyenne journalière. Avec Aujourd'hui,
l'heure actuelle est marquée *Maintenant*.

À partir du build 78, la légende affiche aussi le total de chaque type, identique aux tuiles. Pour la batterie, c'est le niveau du moment (Aujourd'hui), le niveau en fin de journée (Hier et Demain) ou la moyenne (Semaine et Mois). Pour *Demain*, tout est hachuré, car c'est une prévision ; un tiret signifie que RESS ne le sait pas encore.

**Réseau par quart d'heure** (Hier, Aujourd'hui) ou **par jour** (Semaine, Mois) : l'énergie réseau nette en ligne, rouge au-dessus de 0
(achat) et verte en dessous de 0 (injection) ; la couleur change exactement sur la ligne zéro. À côté de la légende figurent l'achat
et l'injection totaux. Avec Aujourd'hui, à côté de *Maintenant*, la **puissance réseau en direct** du GX (L1+L2+L3), actualisée toutes les 5 secondes :
rouge à l'achat, verte à l'injection.

| Grandeur | Calcul (codes VRM : P = soleil, G = réseau, B = batterie ; c = vers les consommateurs, b = vers la batterie, g = vers le réseau) |
| --- | --- |
| Consommation | Gc + Pc + Bc, moins la borne de recharge (pour ne pas compter une session de charge deux fois) |
| Soleil | Pc + Pb + Pg |
| Charge / décharge batterie | Gb + Pb / Bc + Bg |
| Achat / injection réseau | Gc + Gb / Pg + Bg |
| Borne de recharge | `evE` de `live_feed_kwh` |
| Batterie (SoC) | `bs` (moyenne par période) |

Les données ne sont récupérées que lorsque la page est ouverte : à l'ouverture, au choix d'une période et ensuite toutes les 5
minutes. Une réponse de moins de 4 minutes vient de la mémoire. VRM traite les mesures avec un certain retard, donc
la dernière heure peut encore manquer. Si la récupération échoue, les dernières données connues restent avec une notification.
VRM omet les quarts d'heure où rien n'est allé vers ou depuis le réseau ; dans *Réseau par quart d'heure*, ils comptent comme 0.

---

**Vers l'app.** L'onglet 6.0 envoie chaque minute les mesures propres de 3.0 à l'app (retained), pour que l'app n'ait pas besoin des statistiques VRM à la maison ou via VPN :

| Topic | Sens | Contenu |
| --- | --- | --- |
| `robosoft/ress/statistieken/kwartieren` | vers l'app (retained) | hier et aujourd'hui par quart d'heure, y compris le quart d'heure en cours ; Wh répartis comme VRM |
| `robosoft/ress/statistieken/dagen` | vers l'app (retained) | les 30 derniers jours jusqu'à hier, par jour, à chaque nouveau quart d'heure |
| `robosoft/ress/statistieken/kosten` | vers l'app (retained) | les montants d'Hier, Aujourd'hui, Demain, Semaine et Mois, comme sur la page (à partir du build 73) |

## 3. RESS

![RESS](docs/readme/3-ress.png)

Un grand graphique sur **deux jours** : aujourd'hui et demain. Après minuit, le jour précédent reste à gauche jusqu'à ce que les
prix du nouveau jour soient arrivés ; ensuite le graphique avance d'un jour.

**En haut :**

- Légende : Charge (bleu), Décharge (vert), Veille (orange), Achat (ligne bleue pleine),
  Vente (ligne verte en pointillé), SoC (ligne pleine, le SoC mesuré sur le temps écoulé, à partir du build 64),
  SoC prévu (ligne en pointillé à partir de maintenant) et Maintenant (ligne rouge avec l'heure actuelle). Un quart d'heure de charge est à moitié jaune si la batterie charge aussi avec le solaire (mesuré ou prévu, à partir du build 67). Au-dessus du graphique des accolades par cycle (*Cycle 1*, *Cycle 2*, …).
- À droite : *Planning établi HH:MM · vérifié HH:MM*. "Établi" est le dernier moment où la répartition des blocs a vraiment
  changé, "vérifié" le dernier moment où elle a été recalculée. Si ce n'était pas aujourd'hui, la date est ajoutée.
- Par jour : date, **Creux** (prix d'achat le plus bas), **Pointe** (prix de vente le plus haut) et le nombre de cycles.

**Le graphique :**

- Deux lignes de prix par quart d'heure : le **prix d'achat** (ce que vous payez) et le **prix de vente** (ce que vous récupérez), tous deux tout compris
  selon les formules tarifaires de Paramètres > 2. La ligne de vente monte pendant les heures solaires quand le bonus solaire est actif.
- Étiquettes au prix d'achat le plus bas et au prix de vente le plus haut par jour (en gras), et toutes les 3 heures le prix d'achat. Les étiquettes ne se chevauchent jamais.
- Ligne violette = minuit, ligne rouge = maintenant. Une ligne rouge en pointillé marque 0,00 € quand il y a des prix négatifs.
- En haut à gauche : **Écart creux-pic minimal requis**, la différence entre prix de vente et prix d'achat nécessaire pour un cycle :

  > écart minimal = (creux + écart de cycle minimal + coût d'usure batterie) / rendement − creux

- **Creux-pic par cycle :** pour chaque cycle (session de charge et de décharge) des deux jours, deux lignes grises en pointillé, du
  quart d'heure d'achat le moins cher dans le bloc de charge au quart d'heure de vente le plus cher dans le bloc de décharge : la plus basse à la hauteur
  du creux, la plus haute à la hauteur de la pointe. Sous la ligne du haut figure la différence (pointe − creux), en **vert** si
  elle atteint au moins l'écart minimal requis, sinon en **rouge**. Attention : le planning est plus strict et utilise le quart d'heure
  le plus cher du bloc de charge (voir [Planning](#planning-continu-à-partir-du-build-61)).
- L'axe des y s'adapte automatiquement aux prix des deux jours.

**La barre de blocs** sous le graphique montre par quart d'heure ce que fait le planning : bleu = charge, vert = décharge,
À partir du build 75, une bande **rose** en bas de la barre montre quand la voiture charge : prévu (hachuré) et déjà chargé (plein).
orange = veille, gris foncé = pas encore de prix. Un mode manuel actif remplace les quarts d'heure dans la barre
de maintenant jusqu'à la fin de ce mode.

**Détail du quart d'heure.** Survolez un quart d'heure (ou touchez-le) pour les détails :

```
16-12 18:15-18:30 | Décharge (82%) | Achat : 0,3120 € | Vente : 0,3260 €
```

En charge, l'objectif de SoC (le SoC maximum) est affiché, en décharge le SoC prévu après ce quart d'heure, en veille le MinSoC de veille.

**Prix horaires.** Si les prix au quart d'heure d'un jour ne sont pas encore publiés, une notification rouge apparaît sous *Détail du quart d'heure*,
par exemple *19-12-2026 : encore des prix horaires, les prix au quart d'heure ne sont pas encore publiés. Dernière tentative 18-12-2026
17:04, prochaine 17:19.* (voir [Récupération des prix](#récupération-des-prix)). La ligne du graphique est alors un escalier par heure.

**Recalculer Prix et Blocs Maintenant.** Récupère immédiatement à nouveau les prix d'aujourd'hui et de demain et recalcule les blocs
(même bouton que sur la page d'accueil).

Les jours de passage à l'heure d'été et d'hiver sont gérés correctement : le graphique suit le nombre réel de quarts d'heure (92, 96 ou 100).
Si les prix de demain manquent encore après 13:00, la raison et la prochaine tentative figurent sous le graphique (ou dans la moitié vide).

---

### Déroulement : prévu et réel (à partir du build 80)

![Déroulement](docs/readme/3b-verloop.png)

Le bouton **Déroulement** se trouve sous la barre colorée. Les flèches permettent de revenir un jour en arrière.

- **En haut** figurent la charge, la décharge, le solaire et la consommation : le réel et le prévu. Le trait blanc est le prévu. En dessous, l'écart en pourcentage, aussi sur 7 jours.
- **La liste** montre le prévu et le réel par quart d'heure. Les quarts d'heure qui se sont bien passés sont regroupés sur une ligne ; cliquez dessus pour les voir. Les boutons au-dessus permettent de choisir Charge, Décharge, Veille ou Écarts seulement.
- **Rouge** : moins de la moitié de l'énergie prévue, sans raison connue. **Orange** : plus de 20 % d'écart. Les petites différences, jusqu'à 0,3 kWh, ne comptent pas.
- **Raisons connues**, par exemple : objectif de charge atteint, énergie gardée pour la maison, mode manuel, session d'apprentissage, Dynamic ESS activé ou batterie qui autorise moins. Elles ne déclenchent pas d'avertissement.
- **Panneaux solaires** : le rendement mesuré des 14 derniers jours utilisables, et de la même période un an plus tôt. Ce chiffre est indépendant de l'ajustement automatique, une baisse lente se voit donc aussi. Il faut au moins 5 jours utilisables.
- Le planning est enregistré à partir du build 80. Pour les jours antérieurs, vous ne voyez que la mesure.

**Avertissement.** Dans la minute qui suit chaque quart d'heure, RESS vérifie si l'énergie est réellement entrée dans la batterie ou en est sortie. Une fenêtre s'affiche sur chaque page en cas de :

- 2 quarts d'heure rouges de suite (un quart d'heure de veille entre les deux ne compte pas) ;
- 3 quarts d'heure rouges en 3 heures ;
- plus d'un quart et au moins 1 kWh manquant en 3 heures.

![Avertissement](docs/readme/3c-waarschuwing.png)

*Vu* ferme la fenêtre dans ce navigateur. Si un autre quart d'heure échoue ensuite, elle revient. Tant que le problème n'est pas résolu, un point d'exclamation rouge figure sur le bouton **Déroulement**.

**Décalage.** Si le solaire, la consommation, la charge ou la décharge s'écarte dans le même sens 5 des 7 derniers jours (plus de 20 % et 2 kWh), c'est indiqué dans le déroulement et une fois sous *Dernières notifications*. RESS n'ajuste rien lui-même.

## 4. Borne de recharge

![Borne de recharge](docs/readme/4-laadpaal.png)

Commande de la Victron EV Charging Station via MQTT sur le Cerbo, avec une minuterie qui tourne sur le Cerbo lui-même.
Le tableau de bord et l'app RESS utilisent **la même minuterie** (topic `robosoft/evtimer/*`), le téléphone n'a donc pas besoin d'être allumé.
Depuis le build 73, cette minuterie fait partie de RESS (onglet 7.0, groupe *Laadtimer*). Si l'ancien onglet *Victron custom laadplanner* est encore là, supprimez-le et cliquez sur **Deploy** ; d'ici là, RESS ne pilote pas la borne en double.

### 4.1 État

Mode de la borne de recharge (Manuel, Auto ou Planifié) et six valeurs :

| Valeur | Source |
| --- | --- |
| Statut | Déconnectée, Connectée, **En charge** (vert), Chargée, En attente du soleil, En attente du démarrage, SoC bas, ou une erreur (défaut de terre, courant résiduel, surchauffe, …) |
| Puissance | `Ac/Power` (W) |
| Courant | courant de charge réglé `SetCurrent` (A) |
| Session | énergie chargée pendant cette session (kWh) |
| Durée de charge | durée de la session (h:mm) |
| Minuterie | *démarrage dans 4:26 h*, *arrêt dans 1:15 h* ou *en attente de la voiture* (orange) |

### 4.2 Commandes

- **Démarrer / Arrêter.** Sans planning : *Démarrer la charge* et *Arrêter la charge* (l'arrêt demande une confirmation). Avec un planning :
  *Démarrer minuterie* active le planning ; *Arrêter minuterie* le désactive (le planning reste affiché jusqu'à ce que vous quittiez la page). Quand la voiture charge selon
  le planning, le bouton de droite devient *Arrêter la charge*. Démarrer/arrêter ne fonctionne qu'en mode Manuel de la borne.
- **Courant de charge.** De 6 A jusqu'au courant maximal de la borne, par pas de 1 A. La nouvelle valeur part vers la borne après une pause de 0,7 s.
- **Mode de minuterie :**

  | Mode | Signification |
  | --- | --- |
  | Arrêt | pas de planning |
  | Démarrage/arrêt | charger de l'heure de début à l'heure de fin |
  | Arrêt à | charger maintenant, s'arrêter à l'heure de fin |
  | Recharge intelligente | Node-RED planifie et pilote la voiture à côté de la batterie domestique (à partir du build 64, voir 4.4) |
  | 🗑 | effacer le planning (avec confirmation), aussi sur le Cerbo |

  Le mode ne peut pas être changé tant que la minuterie est activée ou en cours.
- **Enregistrement avec Démarrer minuterie** (à partir du build 71). Vos choix de *Mode minuterie*, d'heures et de *Recharge intelligente* ne sont d'abord qu'une proposition à l'écran : RESS calcule les coûts et le SoC prévu, mais n'enregistre rien.
  Seul *Démarrer minuterie* enregistre tout. Si vous changez de page ou actualisez avant, tout revient aux valeurs par défaut : *Arrêt*, 10 A, charger jusqu'à 100 %, prêt à 07:00 et niveau de départ vide. Les profils de voiture sont conservés.
  Si vous cliquez sur *Démarrer minuterie* juste après une modification, RESS calcule d'abord, puis démarre avec les nouvelles valeurs (à partir du build 72). Si cela ne suffit pas, vous choisissez d'abord la suite.
  Une fois la minuterie en marche, les modifications partent immédiatement vers le Cerbo.
- **Cerbo ✓ / Enregistré HH:MM.** Vert quand la minuterie sur le Cerbo a répondu dans les 90 dernières secondes et confirmé la dernière
  modification. Rouge *Injoignable* quand la minuterie ne répond pas. Sans confirmation dans les 30 s, une notification suit.
- **⚡ Proposition de charge.** Choisissez une durée de charge (par quart d'heure, jusqu'à 12 heures) et obtenez deux propositions à partir des prix au quart d'heure RESS
  des 24 prochaines heures :
  - *Le moins cher* (ou *Le moins cher la nuit* quand le début est entre 21:00 et 07:00) : la fenêtre contiguë avec le prix d'achat moyen le plus bas ;
  - *Dès que possible* : le premier quart d'heure complet à partir de maintenant.

  Si les deux sont à moins d'une demi-heure l'un de l'autre, il n'en reste qu'un. *Enregistrer* transforme la proposition en planning (mode Démarrage/arrêt).

### 4.3 Minuterie et coûts

- **Début et Fin** avec −/+ par pas d'un quart d'heure. Une heure de début dans le passé passe au quart d'heure suivant.
  Si le démarrage réussit plus tard (voiture pas encore branchée, ou la borne ne répond pas), **l'heure de fin se décale aussi**, pour que
  la durée de charge reste la même. Raccourcir avant maintenant pendant une session en cours demande d'abord une confirmation.
- **Résumé :** durée de charge · env. kWh / coûts, et le prix moyen, le plus bas et le plus haut.
- **Diagramme en barres** par quart d'heure : hauteur = prix ; couleur **verte** (tiers le moins cher), **orange** (tiers du milieu) ou
  **rouge** (tiers le plus cher) de l'écart de prix dans la session. Pendant la charge, les quarts d'heure passés sont orange,
  le reste gris, avec une ligne rouge pour maintenant.
- **Par quart d'heure :** tableau avec l'heure, le prix par kWh et les coûts par quart d'heure, avec le total.
- **Astuce :** si démarrer une heure plus tard coûte au moins 0,05 € de moins, c'est indiqué avec le montant.

**Calculs :**

> puissance (kW) = courant de charge (A) × 230 V × 3 phases / 1000
>
> énergie par quart d'heure (kWh) = puissance / 4  (à 16 A : 11 kW, 2,76 kWh par quart d'heure)
>
> coûts par quart d'heure = énergie dans ce quart d'heure (partiel) × prix d'achat de ce quart d'heure

Le prix est le **prix d'achat par quart d'heure** de la table de prix RESS (tout compris, voir Paramètres > 2). Pendant la charge :

> jusqu'ici = énergie de session mesurée × prix moyen pondéré dans le temps des quarts d'heure passés
>
> reste à faire = énergie estimée des quarts d'heure (partiels) restants × leur prix

**Notifications :** voiture non branchée (la minuterie démarre dès que la voiture est là, vérifié toutes les 5 minutes) ; démarrage ou arrêt
échoué (nouvel essai toutes les 5 minutes) ; démarrage réussi plus tard (heure de fin décalée) ; le démarrage n'a pas réussi avant
l'heure de fin ; le Cerbo n'a pas confirmé la dernière modification.

**Ne pas décharger la batterie dans la voiture.** Quand la voiture charge (plus de 500 W) alors que RESS est en veille, le pilotage garde la
batterie domestique immobile, pour que la puissance de la voiture vienne du réseau et non de la batterie domestique ; voir *Batterie domestique pendant la charge* en 4.4.

### 4.4 Recharge intelligente

Quatrième mode de minuterie **Recharge intelligente** (à partir du build 64) : Node-RED planifie la voiture à côté de la batterie domestique et pilote lui-même la borne ; la minuterie est alors désactivée.

Ce que montre la page dépend du mode de minuterie, comme dans l'application (à partir du build 73) :

| Mode de minuterie | Ce que vous voyez |
| --- | --- |
| Arrêt et Arrêter | aucun bloc pour la voiture |
| Marche/arrêt, pas encore démarré | *Voiture et objectif* : voiture, batterie au départ et charger jusqu'à. L'heure d'arrêt et la proposition de recharge en découlent. Seulement si vous avez déjà saisi une voiture |
| Recharge intelligente, pas encore démarrée | *Recharge intelligente* avec tous les champs ci-dessous, puis le planning |
| Recharge intelligente, session en cours | une ligne avec la voiture, l'objectif et l'heure de fin. Ils sont fixes ; cliquez d'abord sur *Arrêter minuterie* pour les modifier. Le choix *Si la batterie domestique charge aussi* reste possible |

![Recharge intelligente](docs/readme/4b-slim-laden.png)

Les champs :

| Champ | Fonction |
| --- | --- |
| Voiture | choisir un profil de voiture ; *Nom et données* (nom, capacité utile en kWh, pertes prévues en %) et *Nouvelle voiture*. Les pertes s'apprennent après chaque session (question *Cet objectif a-t-il été atteint ?*) |
| Batterie au départ | le SoC de la voiture au branchement ; à remplir à chaque démarrage. Avec un dongle OBD2, RESS le remplit (voir ci-dessous) |
| Charger jusqu'à | SoC cible, au moins départ + 25% ; à partir de 75% au départ fixé à 100% |
| Prête à | heure de fin ; le planning vise une demi-heure plus tôt |
| Si la batterie domestique charge aussi | **10 A** à côté de la batterie domestique (la batterie domestique garde ses quarts d'heure les moins chers, la voiture charge à côté à 10 A, avant et après à 16 A) ou **16 A, priorité voiture** (16 A partout ; la batterie domestique reçoit ce qui reste sur le raccordement) |

**Niveau de batterie depuis la voiture (facultatif, à partir du build 78).** Avec un dongle OBD2 dans la voiture et un ESP32 près de l'allée comme lecteur, RESS sait à quel point la voiture est chargée.

- Créez une *Clé du lecteur* dans *Paramètres* > 9 et mettez-la dans l'ESP32. Associez ensuite le dongle dans *Nom et données* de la voiture et choisissez le type de voiture.
- Quand la voiture rentre, RESS remplit *Batterie au départ* et indique l'heure de la mesure. Vous pouvez toujours modifier la valeur. Une mesure reste valable 12 heures ; cela se règle dans *Paramètres* > 9.
- Pendant la charge, RESS suit le niveau mesuré et s'arrête à l'objectif mesuré. Il ajuste aussi la perte de charge. Les deux se désactivent par voiture.
- Cliquez sur la ligne du niveau de batterie pour voir toutes les données de la voiture, comme l'état de santé de la batterie, la tension des cellules, le kilométrage et les codes d'erreur. Seul un Administrateur voit le numéro de châssis (VIN) ; il n'apparaît jamais dans le journal, une sauvegarde ou l'application.
- Une mesure ne démarre jamais la charge d'elle-même. Sans dongle ni lecteur, la Recharge intelligente fonctionne comme toujours.

**Planification.** Quarts d'heure jusqu'à *Prête à* (au moins 24 heures à l'avance ; si les prix de demain manquent, provisoirement avec ceux d'aujourd'hui). Par quart d'heure le courant
qui tient dans la limite de raccordement à côté de la batterie domestique et de la maison ; le soleil compte comme gratuit (70% du soleil prévu, à partir de 6 A). À partir du build 76, la charge commence
au meilleur moment et continue sans interruption jusqu'à l'objectif. Pendant les quarts d'heure les plus chers, la voiture charge à 6 A, le courant le plus bas. La charge ne s'interrompt que s'il ne reste pas 6 A sur le raccordement. Le planificateur de la batterie domestique (2.0) garde libres sur le raccordement les quarts d'heure prévus pour la voiture.

**Résumé** : nécessaire pour la voiture (avec pertes), quarts d'heure de charge, voiture prête ou voiture atteint, soleil dans la voiture, batterie domestique de-à, coûts. En dessous le graphique
jusqu'à *Prête à* (hauteur = prix d'achat) et les périodes de charge. **Proposition d'utiliser la batterie domestique** : si charger la voiture depuis la batterie domestique aux quarts d'heure chers économise au moins
0,25 € et qu'il reste assez pour la maison, avec *Utiliser* / *Pas maintenant*. **Trop peu de temps** : *Démarrer la charge* ouvre une fenêtre avec *16 A, priorité voiture*,
*Heure de fin plus tardive* (un choix ne fait qu'ajuster la saisie) et *Démarrer quand même, jusqu'à x%*.

**Exécution** (toutes les 5 s) : Mode 0 (manuel), courant de charge et démarrage/arrêt par quart d'heure, avec au plus une écriture par 30 s ; les kWh chargés sont mesurés.
La session s'arrête quand la voiture a fini ou 30 minutes après *Prête à*. Si le raccordement devient trop juste, le courant de charge baisse temporairement, jusqu'à 6 A au plus bas.

**Quand la voiture a-t-elle fini ?** (à partir du build 75, dans chaque mode)

- La voiture ne demande presque plus de courant pendant 5 minutes, après avoir réellement chargé. Le statut *Chargé* de la borne ne suffit pas : il apparaissait parfois avant même le début de la charge.
- Ou les kWh calculés sont chargés. Si *Charger jusqu'à* est à 100 %, la voiture continue à 6 A (à partir du build 76) pour équilibrer ses cellules, jusqu'à ce qu'elle s'arrête d'elle-même ou jusqu'à la fin de *Poursuivre la voiture après 100%* (Paramètres > 4, 60 minutes par défaut).
- Quand la charge est terminée, le *Mode minuterie* revient de lui-même sur *Arrêt* (à partir du build 76). Si vous cliquez vous-même sur *Arrêter minuterie*, votre choix reste jusqu'à ce que vous ouvriez une autre page.
- Si vous n'avez pas saisi *Batterie au départ* avec *Marche/arrêt* ou *Arrêter*, la charge s'arrête à l'heure d'arrêt.
- Si la voiture ne démarre pas, RESS réessaie trois fois. En cas d'échec, un message vous demande de déverrouiller puis verrouiller la voiture, ou de rebrancher la prise.

**Courant de charge temporairement plus bas.** Si votre maison dépasse la limite de raccordement, la voiture recule d'un cran : après 60 secondes pour un petit dépassement, après 10 secondes au-delà de 1500 W. Après 5 minutes de marge, 1 A est ajouté chaque minute.
La page indique pourquoi le courant est plus bas et à quelle heure il remontera au plus tard.

Les sessions terminées vont dans l'Historique. Profils, choix et une session en cours sont gardés dans le fichier de paramètres et survivent à un redémarrage.

**Batterie domestique pendant la charge** (2.0, RESS seulement) : quand la voiture charge (plus de 500 W) et que la batterie domestique est en veille, la consigne réseau passe à la
limite de raccordement et le courant de charge max DVCC à 0 A, pour que la batterie ne se décharge pas dans la voiture et ne charge pas non plus depuis le réseau. Si le soleil injecte plus de 250 W
pendant 1 minute, veille normale (le soleil va dans la batterie) ; retour quand la batterie se décharge de 250 W ou plus pendant 1 minute (au moins 5 minutes entre les changements). Si la
batterie domestique est utilisée pour la voiture, veille avec l'onduleur limité à la puissance prévue pour la voiture. En décharge, l'onduleur est limité à la puissance de décharge
prévue ; sans plafond d'onduleur connu, la consigne augmente de la puissance de la borne. Sans plafond DVCC connu, l'ancienne règle reste :
augmenter la consigne de la puissance de la borne.

---

## 5. JK-BMS

![JK-BMS](docs/readme/5-jk-bms.png)

Toutes les données du JK BMS, dans le style de l'app JK (cartes noires, valeurs vertes). Les données viennent du
service batterie du Cerbo (`N/<portal>/battery/<instance>/…`). La page choisit la batterie avec "JK" dans son nom, sinon la
batterie avec des tensions de cellule individuelles, sinon la première. **Seul ce que le BMS transmet est affiché** ; les valeurs manquantes
sont omises (y compris des lignes entières). Une batterie qui n'a rien envoyé depuis 10 minutes ne compte plus.

Ce que vous voyez dépend de la connexion :

- **Bus CAN** (BMS-Can, comme sur la capture) : le BMS transmet le résumé que Victron connaît via CAN : tension,
  courant, SoC, SoH, capacité, CCL/CVL/DCL, cellule la plus haute et la plus basse (sous la forme *module::cellule*, par exemple `00::08`), températures,
  alarmes et modules. **Les tensions de cellule individuelles, la température MOS, les cycles de charge et les informations d'équilibrage n'en font pas partie.**
- **USB/série** (dbus-serialbattery) : en plus toutes les tensions de cellule, l'équilibrage par cellule, la température MOS, les cycles de charge
  et plus d'historique.

Avec le bus CAN la page est compacte : les cartes qui restent vides via CAN (Temps réel, Tensions des cellules) ne sont pas affichées.

| Carte | Contenu |
| --- | --- |
| Aperçu | anneau de SoC avec les Ah restants *sur* les Ah nominaux ; tension, courant, puissance, état (mode de charge comme Bulk/Absorption/Float, sinon *Charge*, *Décharge* ou *Repos* selon le courant, ±0,5 A), temps restant (∞ en charge), capacité restante et écart de tension ; en série aussi le nombre de cellules et les pastilles *Charge*, *Décharge*, *Équilibrage* ON/OFF |
| Cellules et limites | cellule la plus haute et la plus basse avec pack et cellule (par exemple *pack 1, cellule 9* ; la plus basse en rouge), écart de tension, température la plus haute/basse, limite de charge (CCL/CVL), limite de décharge (DCL), santé (SoH) et alarmes actives (*aucune* si tout est OK) |
| Temps réel | série seulement : Bat. Power, Capacity, Remain. Cap., Volt.-Diff, MOS Temp., Battery T1–T4, Cell AVG, Cycle Count, Total Ah Drawn, Heater, Volt. et Current |
| Tensions des cellules | série seulement : toutes les tensions de cellule (jusqu'à 32). Rouge = cellule la plus basse, gris = cellule la plus haute, ⇄ = cellule en équilibrage |
| Contrôle de charge | tension de charge (CVL), *batterie pleine à* (la CVL pendant le dernier bulk/absorption), courant de charge (CCL), courant de décharge (DCL), sous-tension ; en série aussi le mode de charge, ce qui limite la charge/décharge et la dernière charge complète |
| Appareil et état | produit, ID produit, numéro de série, firmware, (matériel), connexion, capacité nominale, instance, connecté, modules en ligne/hors ligne et modules bloquant la charge/décharge ; en série aussi charge/décharge/équilibrage autorisés, équilibrage en cours et chauffage |
| Alarmes | à côté d'Historique ; une tuile par alarme que le BMS connaît, avec *OK*, *Avertissement* (orange) ou *Alarme* (rouge). Via CAN : tension basse, courant de charge et de décharge élevé, déséquilibre des cellules, température de charge haute et basse, température haute et basse, tension de cellule haute et erreur interne |
| Historique | énergie chargée et déchargée (kWh), température de cellule la plus haute/basse, santé mesurée (SoH) ; en série aussi cycles de charge, décharges, total déchargé (Ah), alarmes de sous- et surtension et tensions min./max. |

**Calculs :** écart de tension = cellule la plus haute − la plus basse (si le BMS ne le transmet pas) ; moyenne des cellules = somme des
tensions de cellule / nombre de cellules ; puissance = tension × courant (si le BMS ne la transmet pas) ; capacité restante =
capacité nominale − Ah consommés (si le BMS ne la transmet pas).

La tension *batterie pleine à* (CVL) et la tension de la batterie vont aussi au pilotage dans l'onglet 2.0 : elles servent à
la [recharge complémentaire jusqu'à la CVL](#recharge-complémentaire-jusquà-la-cvl) et au champ calculé *Batterie pleine à* dans Paramètres > 4.

La page demande toutes les valeurs au Cerbo au démarrage puis toutes les heures (keepalive) ; entre-temps seuls les
changements arrivent. La page s'actualise toutes les 5 secondes.

### 5.1 Santé de la batterie

![Santé de la batterie](docs/readme/5b-accugezondheid.png)

Une page à part dans le menu (`/accugezondheid`, onglet 9.0). En haut cinq chiffres : **Santé**, **Capacité** et **À pleine puissance** de la dernière session
d'apprentissage, **Rendement total** (onduleurs compris) et **Résistance interne** de la mesure continue par mois. Sur un PC, tout tient sur un écran.
Tout le monde peut regarder ; seul un administrateur peut démarrer ou arrêter une session et appliquer des valeurs.

**Session d'apprentissage.** Un cycle complet, *d'abord pleine, puis vide et à nouveau pleine*, mesure combien d'Ah la batterie contient vraiment. La première mesure
approuvée vaut 100 % ; les sessions suivantes y sont comparées.

| Choix | Fonctionnement |
| --- | --- |
| La plus rapide (par défaut) | toutes les étapes à la suite, avec seulement le repos obligatoire de 30 minutes. Le temps sans réserve le plus court compte d'abord, puis le prix le plus bas |
| La moins chère | les heures les moins chères : au plus 12 heures d'attente une fois pleine, au plus 4 heures une fois vide |
| Démarrer maintenant | commence tout de suite |

1. **Puissance** : décharge à la *Puissance de test* (par défaut *Décharge jour max*, ensuite celle de la première mesure), charge au maximum du moment (*Charge jour max* ou *Charge nuit max*, dans la limite du raccordement).
2. *Pleine* est la tension de charge (CVL) du JK-BMS. *Vide* est la cellule la plus basse à 3,00 V (réglable), ou plus tôt si le BMS réduit la puissance à presque zéro.
3. **Sans réserve** (rouge) : le temps où le SoC est sous le *SoC minimum en veille*. Si le réseau tombe alors, il n'y a presque plus de courant. Les heures sont indiquées à l'avance pour chaque choix.
4. Si les prix de demain manquent, RESS calcule provisoirement avec ceux d'aujourd'hui et choisit à nouveau dès qu'ils arrivent.
5. Si les Ah chargés et déchargés diffèrent de plus de 3 %, la mesure est rejetée. Avec une autre puissance de test ou une autre valeur de vide à la cellule la plus basse, une mesure n'est pas comparable.

La session ne démarre que si Dynamic ESS est désactivé, qu'aucun mode manuel n'est actif, que le JK-BMS donne des données récentes sans alarme, que les cellules sont à au moins 10 °C
et qu'aucune voiture n'est prévue pendant ces heures. Elle s'arrête toute seule, et la planification normale reprend aussitôt, en cas d'alarme, de cellules trop froides, d'absence de
données du JK-BMS, de Dynamic ESS activé ou d'un mode manuel (dans ce dernier cas, le tableau de bord demande d'abord si la session peut être arrêtée). La session
survit à un court redémarrage de Node-RED.

**Graphique.** Puissance, courant et tension l'un sous l'autre, mesurés par les onduleurs (vebus via MQTT, moyenne par minute) ; en pointillé, le prévu. Cliquez sur un test dans
l'historique pour son graphique. Le tableau *Rendement* compare le côté réseau et le côté batterie des onduleurs avec le JK-BMS.

**Résultat.** RESS ne change rien tout seul : *Appliquer* place le rendement mesuré ou la capacité mesurée dans Paramètres > 4.

**La mesure continue** ne commande rien : chaque mois, RESS additionne l'énergie entrante et sortante (rendement) et déduit la résistance interne des sauts de courant.
Les données sont écrites tour à tour dans `ess_accu_gezondheid_a.json` et `ess_accu_gezondheid_b.json` à côté du fichier des paramètres ; il reste donc toujours un bon fichier après une coupure.
**Boutons bloqués (à partir du build 69).** Pendant la session, tous les autres boutons de toutes les pages sont gris. Un clic montre ce que fait la batterie, quand le test se termine et un bouton
vers la session. Consulter les pages, le manuel et l'arrêt de la session fonctionnent normalement. Les commandes de l'application sont aussi refusées, avec la raison. Si la voiture est en charge, ou si une session de recharge est prévue dans ces heures, la session d'apprentissage ne démarre pas.

**Rendement des onduleurs** (à partir du build 77, bouton *Par mois*). Pour chaque mois, vous voyez ce qui reste à la **charge** (du réseau à la batterie), à la **décharge** (de la batterie à la maison ou au réseau) et **ensemble**, aussi par puissance. Avec ‹ ›
vous remontez jusqu'à 12 mois. RESS l'additionne en continu à partir de la puissance indiquée par les onduleurs et du courant et de la tension du JK-BMS. Une ligne apparaît à partir de 5 kWh dans ce sens ; les premiers jours, il y a donc un tiret.
Avec des mesures qui s'écartent chacune de 2% seulement, la charge ou la décharge peut déjà être fausse de quelques points. Si le JK-BMS mesure le courant trop haut ou trop bas, charge et décharge se décalent en sens opposé ; *ensemble* reste juste. RESS
n'affiche pas un résultat impossible (plus de 100% ou moins de 50%) et vous demande de contrôler la mesure de courant du JK-BMS. Ces chiffres ne pilotent rien.

Les mesures par minute des 10 dernières sessions sont dans `ess_accu_leersessie_<numéro>.json`.

---

## 6. Paramètres

![Paramètres](docs/readme/6-instellingen.png)

![Paramètres, colonnes 5 à 8](docs/readme/6b-instellingen.png)

Neuf colonnes, dont quatre toujours visibles. En haut à droite de la barre de menu se trouvent deux flèches avec les
colonnes hors de vue entre elles (cliquez pour les afficher) ; flèche gauche/droite du clavier fait aussi défiler.
Sur un écran étroit, les colonnes sont empilées et il n'y a pas de flèches. La colonne 5 (Accès) est décrite dans [7. Accès](#7-accès), la colonne 6 dans [6.5 API](#65-api), la colonne 7 dans [6.6 Données](#66-données), la colonne 8 dans [6.7 Actualisation](#67-actualisation), la colonne 9 dans [6.8 Appareils externes](#68-appareils-externes). À l'ouverture, *Chargement des paramètres…* apparaît brièvement jusqu'à ce que tous les champs soient remplis.

**Parties dépliables** (à partir du build 78). Chaque colonne se compose de parties, comme *SoC et horaires* et *Puissances*. Elles sont fermées à la connexion ; cliquez sur un titre pour l'ouvrir. Plusieurs peuvent être ouvertes à la fois, et elles le restent quand vous changez de page.
Le titre indique si quelque chose est *non enregistré*, s'il reste quelque chose à remplir ou, avec un point d'exclamation, si quelque chose demande votre attention.

Chaque formulaire a **Enregistrer** et **Annuler**. À l'enregistrement, **tous les champs sont d'abord vérifiés** ; s'il y a une erreur,
**rien** n'est enregistré et une notification avec toutes les erreurs apparaît. Les valeurs enregistrées s'appliquent immédiatement
(les blocs sont recalculés) et sont conservées dans `/data/home/nodered/.node-red/ess_dashboard_instellingen.json`,
elles survivent donc à un redémarrage.

### 6.1 Puissance de l'onduleur et SoC

**Réglage rapide** (à partir du build 70) en haut de la colonne : choisissez le type d'onduleur, le nombre, le fusible principal, les fusibles avant et après les onduleurs et la batterie. RESS lit le type et le nombre sur le Cerbo si possible (MQTT activé) et
calcule la limite de raccordement (80% du fusible principal) et les quatre puissances. Vous voyez la proposition, avec les avertissements, avant de cliquer sur *Enregistrer*. Vous pouvez ensuite encore modifier chaque champ. Onduleurs jusqu'à 10 kW par pièce.

| Champ | Par défaut | Limites | Signification |
| --- | --- | --- | --- |
| SoC Minimum DESS (%) | 10 | 5–100 | MinSoC envoyé au GX dès que DESS est activé |
| SoC Minimum Charge (%) | 10 | 5–100 | MinSoC pendant un bloc de charge |
| SoC Minimum Décharge (%) | 35 | 5–100 | la décharge descend jusqu'ici ; limite basse du planning de décharge |
| SoC Minimum en Veille (%) | 10 | 5–100 | MinSoC en veille |
| Consigne réseau en veille (W) | −50 | ± consigne de veille max | consigne en veille (légèrement négative = ne rien prendre au réseau) |
| Mode jour (HH:MM) | 06:00 | heure valide | à partir d'ici les puissances de jour s'appliquent |
| Mode nuit (HH:MM) | 21:00 | heure valide, différente du mode jour | à partir d'ici les puissances de nuit s'appliquent |
| Charge jour max (onduleur, W) | 13500 | 0 … limite de raccordement | puissance de charge de la batterie le jour |
| Décharge jour max (onduleur, W) | −13500 | −limite de raccordement … 0 | puissance de décharge le jour (négative) |
| Charge nuit max (onduleur, W) | 6000 | 0 … limite de raccordement | puissance de charge de la batterie la nuit |
| Décharge nuit max (onduleur, W) | −6000 | −limite de raccordement … 0 | puissance de décharge la nuit (négative) |

Les quatre puissances sont des **puissances maximales de l'onduleur** (jusqu'au build 37 c'étaient des consignes réseau). Elles ne peuvent pas dépasser
la limite de raccordement au réseau. À côté de chacune figure la **Consigne réseau** que RESS utilise alors
(lecture seule) : en charge la limite de raccordement, en décharge la décharge max (avec du soleil la puissance solaire s'ajoute, voir
[Décharge avec soleil](#décharge-avec-soleil)). En veille, la consigne réseau en veille s'applique.

Les unités sont à droite dans les champs. Leur utilisation : voir
[Charge et décharge via les limites de l'onduleur](#charge-et-décharge-via-les-limites-de-londuleur).

**Recharge de la borne la nuit**

| Champ | Type | Calcul / signification |
| --- | --- | --- |
| Limite de raccordement réseau en achat (kW) | saisie, par défaut 13,75 | 1–100 kW ; la capacité de votre raccordement au réseau. Aussi la consigne réseau pendant la charge |
| Limite de raccordement réseau (A) | calculé | kW × 1000 / (230 V × 3 phases), par phase. 13,75 kW = 19,93 A |
| Consommation de nuit (kW/heure) | saisie, 0–50 | consommation domestique moyenne de la nuit passée, remesurée chaque jour au début du mode jour (voir [Consommation de nuit](#consommation-de-nuit)). Modifiable ; vide = ne pas changer. Avant la première nuit complète le champ est vide et ne compte pas |
| Ajuster la consommation nocturne automatiquement | interrupteur, activé par défaut | à partir du build 75. Activé : RESS remplit lui-même la consommation de nuit chaque matin. Désactivé : votre valeur reste et vous voyez en dessous ce qui a été mesuré |
| Borne max (kW) | calculé | limite de raccordement − charge nuit max − consommation de nuit : ce qui reste pour la voiture la nuit quand la batterie charge à pleine puissance. Rouge en dessous de 4,14 kW (moins de 6 A par phase, le courant de charge minimal) |

Exemple : 13,75 − 6,00 − 0,80 = **6,95 kW**.

**Après la décharge (à partir du build 63)**

| Champ | Par défaut | Limites | Signification |
| --- | --- | --- | --- |
| Marge consommation domestique (%) | 10 | 0–50 | RESS garde en réserve après la décharge ce pourcentage de consommation en plus de la consommation prévue (voir [Limite basse après la décharge](#limite-basse-après-la-décharge)) |
| Toujours garder assez pour la maison | désactivé | activé/désactivé | activé : la décharge vers le réseau s'arrête toujours au SoC nécessaire pour la consommation prévue (avec marge) jusqu'à la prochaine charge, même si l'injection rapporte plus. Désactivé : le planificateur choisit par kWh ce qui rapporte le plus (injecter ou garder) |

### 6.2 Marges de cycle et formules tarifaires

| Champ | Par défaut | Limites | Signification |
| --- | --- | --- | --- |
| Coût Usure Batterie (€/kWh) | 0,03 | 0–1 | coût d'un kWh passant par la batterie ; déduit du prix de vente |
| Écart de cycle minimal (€/kWh) | 0,05 | 0–1 | écart minimal entre creux et pointe pour faire un cycle, et pour le premier quart d'heure de décharge |
| Changer l'heure de début à partir de (€ au total) | 0,02 | 0–5 | à partir du build 81 : ce qu'une autre répartition des quarts d'heure de charge et de décharge doit rapporter au total avant que le planning change. Il s'agit de l'avantage sur tout le planning, pas par kWh. 0 = changer au moindre avantage |
| Taxe Énergie (€/kWh) | 0,1065 | 0–1 | élément de la proposition de formule |
| TVA (%) | 21 | 0–50 | élément de la proposition de formule (à côté de Taxe énergie) |
| Supplément achat fournisseur (TVA incl., €/kWh) | 0,02 | −0,5–0,5 | élément de la proposition de formule |
| Compensation/supplément injection (TVA incl., €/kWh) | 0,02 | −0,5–0,5 | élément de la proposition de formule |
| Facteur multiplicateur bonus solaire | 1,10 | 1–2 | élément de la proposition de formule |
| Bonus solaire maximal par an (kWh) | vide | vide ou plus de 0 | à partir du build 78 : jusqu'à combien de kWh injectés par année civile votre fournisseur paie le bonus solaire. Vide = pas de maximum. Voir ci-dessous |
| Formule achat (p = prix du quart d'heure) | `p*1.21+0.02+0.1065` | formule valide | prix d'achat tout compris |
| Formule vente | `p` | formule valide | prix de vente en dehors des heures solaires (ou toujours, sans bonus solaire) |
| Formule vente (bonus solaire inclus) | `(p+0.02)*1.10` | formule valide | prix de vente pendant les heures solaires |

**Formules.** `p` est le prix brut au quart d'heure d'EnergyZero en €/kWh (hors TVA). Seuls les nombres, `p`,
`+ - * /` et les parenthèses sont autorisés ; la virgule peut servir de séparateur décimal. Les formules sont évaluées sans `eval` et testées à l'enregistrement
avec p = 0,1. Une formule invalide n'est pas enregistrée.

Les suppléments viennent après le facteur TVA dans la formule et sont donc des montants **TVA incluse**.

Les formules ne sont **jamais réécrites automatiquement**. Si vous changez la TVA, la taxe énergie, un supplément ou le facteur de bonus solaire,
c'est enregistré et vous recevez une **proposition** que vous pouvez reprendre vous-même :

> achat = `p*(1+tva/100) + supplément achat + taxe énergie`
>
> vente = `p`
>
> vente avec soleil = `(p + supplément injection) * facteur bonus solaire`

À partir du 1er janvier 2027, la compensation entre injection et achat (salderen) prend fin aux Pays-Bas. À partir du build 78, la proposition et les formules par défaut suivent donc ce que les fournisseurs appliquent pour 2027 : vous recevez le prix de marché brut, sans TVA ni taxe énergie, et en journée le supplément et le bonus solaire en plus. Vos propres formules restent telles quelles : vérifiez-les vous-même vers cette date avec les conditions de votre fournisseur.

**Bonus solaire maximal** (à partir du build 78). Si votre fournisseur paie le bonus solaire jusqu'à un certain nombre de kWh par an, saisissez-le ici. RESS compte par année civile toute l'injection entre le lever et le coucher du soleil, y compris celle de la batterie, à partir de ses propres mesures. Une fois le maximum atteint, RESS calcule jusqu'au 1er janvier avec la formule de vente normale : dans le planning, dans *Statistiques* et dans le programme de vente pour VRM.
Sous le champ, vous voyez combien a été utilisé et pour combien de jours il n'y a pas de mesures. Si le montant d'un quart d'heure est négatif, les 10% supplémentaires ne comptent pas ; cela ne fonctionne que si votre formule a la forme `(...)*1.10`.

**Formules à partir d'une date** (à partir du build 75). Dans la partie *Formules*, cliquez sur le texte *Formules à partir d'une date* ; depuis le build 78, une fenêtre s'ouvre. Si vos tarifs changent, saisissez à l'avance la date et les trois nouvelles formules et cliquez sur *Enregistrer*. Jusqu'à la veille incluse, les formules habituelles s'appliquent, ensuite celles-ci. Chaque quart d'heure reçoit la formule de son propre jour, dans la planification et dans *Statistiques*.
RESS ne remplit rien ici de lui-même et avertit autour du 1er janvier 2027 si votre formule de vente contient encore la taxe sur l'énergie ou la TVA et que vous n'avez pas saisi de nouvelles formules. Une fois les formules en vigueur, *Appliquer* les place dans les formules habituelles.

**Corriger les montants dans Statistiques** (à partir du build 75). Si vos formules étaient fausses pendant un temps, corrigez-les d'abord, choisissez *Du* et *Jusqu'au* et cliquez sur *Voir ce qui change*. RESS récupère à nouveau les prix du marché de ces jours et montre combien de quarts d'heure reçoivent un autre prix et la différence.
Rien ne change avant *Corriger*. Les kWh restent identiques et une copie de l'ancien fichier est conservée (`….voor-herstel`). Cela fonctionne avec la source de prix par défaut, pour 400 jours au maximum à la fois.

### 6.3 Emplacement et VRM

| Champ | Signification |
| --- | --- |
| ID de site VRM | le numéro de votre installation dans VRM (3–10 chiffres) |
| Jeton VRM | jeton d'accès VRM (au moins 20 caractères, sans espaces). Affiché masqué ; après l'enregistrement seuls les 4 derniers caractères sont visibles. Laisser vide = garder le jeton actuel |
| Adresse | rue, numéro et ville |
| Rechercher la position GPS | cherche l'adresse via OpenStreetMap (Nominatim, NL/BE/DE) et remplit la latitude et la longitude ; ensuite le fuseau horaire est recherché automatiquement (Open-Meteo) |
| Latitude / Longitude | −90…90 et −180…180 ; modifiables à la main |
| Par défaut | tant qu'aucun emplacement propre n'est enregistré, le flow utilise Groningue (Grote Markt, 53,2192 / 6,5680). Enregistrez votre propre emplacement après l'importation |
| Enregistrer | conserve l'emplacement et VRM ; les heures solaires et le planning de vente VRM sont recalculés et envoyés immédiatement |

Avec l'ID de site et le jeton, le flow envoie le **planning des prix de vente** à VRM (Dynamic ESS). Sans ID de site ou jeton,
rien ne part vers VRM et une notification apparaît.

### 6.4 Batterie et sécurité

| Champ | Par défaut | Limites | Signification |
| --- | --- | --- | --- |
| SoC maximal en charge (%) | 100 | 20–100 | la charge s'arrête à ce SoC (voir [SoC maximum en charge](#soc-maximum-en-charge)) |
| Batterie pleine à (JK-BMS, V) | calculé | | la tension de charge (CVL) que le JK-BMS indique pendant le bulk/absorption, par exemple 57,00 V. Objectif de la recharge complémentaire |
| Durée de charge maximale à 100% de SoC (minutes) | 60 | 0–240 | durée maximale de la charge prolongée jusqu'à la CVL après un bloc de charge ; 0 = pas de charge prolongée (voir [Recharge complémentaire jusqu'à la CVL](#recharge-complémentaire-jusquà-la-cvl)) |
| Poursuivre la charge dès SoC (%) | 100 | 80–100 | à partir du build 75 : la charge prolongée ne commence que lorsque la batterie a atteint ce pourcentage |
| Ajuster la durée de charge automatiquement | activé | activé/désactivé | à partir du build 75. Activé : RESS ajuste lui-même la durée maximale. Désactivé : votre valeur reste et le conseil s'affiche en dessous |
| Poursuivre la voiture après 100% (minutes) | 60 | 0–240 | à partir du build 75 : durée maximale pendant laquelle la voiture continue après 100 % pour équilibrer ses cellules ; 0 = arrêter à 100 % |
| Capacité batterie (au moins 1 kWh) | 32 | 1–1000 | pour le planning et le pilotage de décharge en direct. Jusqu'au build 76 inclus, 0 était permis. Si elle vaut encore 0, RESS ne fait pas de planning et la batterie reste en veille jusqu'à ce que vous indiquiez la taille |
| Rendement charge+décharge (%) | 100 | 50–100 | rendement aller-retour ; le prix de vente est multiplié par celui-ci |
| Consigne de veille maximale (±, W) | 2000 | 0–5000 | limite pour la consigne de veille |
| Consigne de sécurité en cas d'erreur (W) | −50 | −2000…2000 | envoyée au GX quand une valeur est invalide ou que des paramètres manquent |
| SoC minimum de sécurité en cas d'erreur (%) | 10 | 5–100 | idem pour le MinSoC |
| Consigne neutre lors du passage à DESS (W) | −50 | −2000…2000 | la consigne prend cette valeur dès que DESS est activé |
| Mode manuel : durée (minutes) | 60 | 1–1440, entre durée minimale et maximale | durée d'un mode manuel (boutons sur Gestion d'énergie et dans l'app) |
| Mode manuel : durée minimale (minutes) | 15 | 1–240 | limite basse du mode manuel |
| Mode manuel : durée maximale (minutes) | 240 | 15–1440 | limite haute ; aussi la limite pour prolonger |
| Mode manuel : pas prolonger/raccourcir (minutes) | 15 | 1–120 | pas des boutons +15/−15 |

La durée minimale ne peut pas être supérieure à la maximale, et la durée doit se situer entre les deux.

**Limites GX et mode ESS** (de retour dans la colonne 4 depuis le build 78)

| Champ | Signification |
| --- | --- |
| Plafond GX charge (-1 = pas de limite, W) | `/Settings/CGwacs/MaxChargePower` en dehors des blocs de charge et de décharge |
| Plafond GX onduleur (-1 = pas de limite, W) | `/Settings/CGwacs/MaxDischargePower` en dehors des blocs de charge et de décharge |
| Injection max GX (-1 = pas de limite, vide = ne pas changer, W) | `/Settings/CGwacs/MaxFeedInPower` |

Pour les champs GX : −1 = pas de limite, 0 à 30000 W, **vide = ne pas changer**. L'écriture n'a lieu que si la valeur
change vraiment. Les deux **plafonds** sont les valeurs du Cerbo en dehors des blocs et avec Dynamic ESS ; pendant un
bloc de charge ou de décharge, le pilotage règle lui-même le Cerbo plus bas (jamais au-dessus du plafond). Si vous changez un plafond pendant un
bloc, il est conservé et écrit après le bloc. Au premier démarrage du build 38, le flow reprend les valeurs actuelles
du Cerbo comme plafond.

**Mode ESS sur le GX** affiche le mode ESS actuel et les limites du Cerbo :

- *OK : Optimized without BatteryLife* (mode 10–12) est le bon mode ;
- *ATTENTION : Keep batteries charged* (9) : les flows ne pilotent alors pas correctement ;
- *ATTENTION : Optimized with BatteryLife* : BatteryLife ajuste lui-même le MinSoC.

**Charge complète hebdomadaire** (à partir du build 74, désactivée par défaut, sous le formulaire avec son propre bouton *Enregistrer*)

| Champ | Défaut | Choix | Signification |
| --- | --- | --- | --- |
| Charge complète hebdomadaire | désactivé | activé/désactivé | une fois par semaine à 100 % puis maintien à la tension de charge, pour que le JK-BMS puisse équilibrer les cellules. Prioritaire sur le *SoC maximal en charge* |
| Jour préféré | aucun | lundi à dimanche | le jour où RESS le fait de préférence |
| Au plus tard après (jours depuis la dernière charge complète) | 14 | 7 à 14 | après ce nombre de jours, elle a lieu dans tous les cas, même si c'est cher |

- Si une charge est déjà prévue le jour préféré, ou si la charge complète ne coûte presque rien de plus, RESS continue ce jour-là jusqu'à 100 %. Si le jour est cher et qu'aucune charge n'est prévue, RESS la reporte à un jour adapté.
- Le cadre en dessous montre quand la batterie a été vraiment pleine pour la dernière fois, avec l'écart entre cellules, quand cela se reproduira et le coût supplémentaire approximatif. En cas de report, il devient orange et indique le jour d'origine et la raison.
- *Vraiment pleine* signifie 30 minutes à la tension de charge avec un écart entre cellules de 10 mV au plus, sinon 60 minutes. Sans JK-BMS, 60 minutes à 100 % comptent. Une batterie qui se remplit d'elle-même, par exemple grâce au soleil, compte aussi.
- RESS ne le fait pas pendant une session d'apprentissage, avec RESS éteint ou avec Dynamic ESS activé. En cas d'échec, RESS réessaie un prochain jour adapté.

---

### 6.5 API

La colonne 6 a deux blocs dépliables. L'en-tête montre la source avec le dernier état (vert OK, orange attention, rouge erreur).
Chaque bloc a **Tester** (une requête avec les champs remplis, pas encore enregistrés ; ne change rien), **Enregistrer** et
**Par défaut** (remet les champs sur EnergyZero ou Meteoserver ; utilisé seulement après Enregistrer). Les clés ne sont stockées que sur le Cerbo
(en mémoire et dans le fichier de paramètres), jamais dans les flows ni dans git. Le tableau de bord n'affiche que les 4 derniers caractères ;
un champ de clé vide à l'enregistrement = garder la clé enregistrée, *Effacer la clé* la supprime.

**Prix de l'électricité**

| Champ | Par défaut | Signification |
| --- | --- | --- |
| Nom de la source | EnergyZero | pour les notifications et le tableau de bord |
| Modèle d'URL | `https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval={interval}&energyType={energietype}` | espaces réservés `{datum}` (date), `{interval}`, `{energietype}` (type d'énergie), `{key}` ; doit commencer par `http(s)://` et contenir `{datum}`. Un ancien modèle contenant `INTERVAL_QUARTER` fonctionne aussi |
| Format de date | dd-mm-yyyy | ou yyyy-mm-dd, dd/mm/yyyy |
| Type d'énergie | ENERGY_TYPE_ELECTRICITY | pour `{energietype}` |
| Intervalle quart d'heure / heure (repli) | INTERVAL_QUARTER / INTERVAL_HOUR | heure = repli quand les prix au quart d'heure ne sont pas encore disponibles (chaque heure = 4 quarts d'heure) |
| Clé API / Clé en en-tête | vide | champ d'en-tête vide = la clé va dans l'URL via `{key}` |
| Chemin vers la liste / Champ heure / Champ prix | base / start / price.value | où se trouvent les prix dans la réponse (points pour les champs plus profonds). Heure en texte ISO ou en temps unix |
| Unité de prix | €/kWh | ou €/MWh, ct/kWh (converti en €/kWh) |
| Pas encore disponible : code d'état / texte | 404 / do not span | détecte "prix au quart d'heure pas encore publiés" |

Enregistrer récupère immédiatement les prix avec la nouvelle source. Les heures de récupération restent les mêmes (voir [Récupération des prix](#récupération-des-prix)).
Le prix est le prix de marché brut (p) ; la TVA, le supplément et la taxe sont calculés par les formules de la colonne 2. Le champ URL des prix dans l'app écrit le même modèle.

**Prévision solaire**

| Champ | Par défaut | Signification |
| --- | --- | --- |
| Récupérer la prévision solaire | désactivé | activé = récupérer selon *Récupérer toutes les* |
| Nom de la source / Modèle d'URL | Meteoserver / `https://data.meteoserver.nl/api/solar.php?lat={lat}&long={lng}&key={key}` | espaces réservés `{lat}`, `{lng}`, `{postcode}` (d'après l'adresse en colonne 3) et `{key}` |
| Clé API | | votre propre clé de meteoserver.nl (gratuit : 500 requêtes par mois) |
| Récupérer toutes les | 2 heures | 1, 2, 3, 4 ou 6 heures ; après une erreur de nouveau au plus tard dans l'heure |
| Chemin vers la liste / Champ heure (unix s) / Champ irradiance (W/m²) | forecast / time / gr_w | chaque valeur vaut pour l'heure qui se termine à cette heure |
| Rendement du système | 85% | part du rayonnement qui devient de l'électricité. Avec *Ajuster automatiquement* (désactivé par défaut), RESS la rapproche chaque nuit de 2% au maximum de la production mesurée, à partir de 5 jours utilisables. Les jours où les onduleurs étaient limités ne comptent pas |
| Panneaux par orientation | | N, E, S, O et Toit plat activé/désactivé, par orientation puissance (Wc) et inclinaison (par défaut 35°, toit plat 0°) |

Par heure, le flow (onglet 1.0, groupe 1.5) calcule la position du soleil à la demi-heure, sépare l'irradiance en lumière directe et
diffuse (diffuse 25% par ciel clair jusqu'à 100% par couverture totale), la convertit sur le plan des panneaux par
orientation et multiplie par les Wc et le rendement. Le test affiche le lieu, le nombre de valeurs horaires et les kWh prévus pour aujourd'hui
(reste de la journée), demain et après-demain. La prévision est utilisée dans le planning continu (à partir du build 61), la prévision dans Statistiques (à partir du build 60), *Soleil prévu* et la ligne Production solaire dans Gestion d'énergie et dans la recharge intelligente (à partir du build 64).

### 6.6 Données

![Sauvegarde](docs/readme/6c-backup.png)

![Journal](docs/readme/6d-logboek.png)

| Partie | Fonctionnement |
| --- | --- |
| Sauvegarde (auparavant *Exporter*) | Met tous les paramètres, le jeton VRM, les clés API, les codes Authenticator et votre propre compte dans un seul fichier, chiffré avec votre code PIN. Les statistiques et les autres comptes ne sont pas inclus. Vous choisissez où : sur le Cerbo (5 au maximum), sur une clé USB ou une carte SD, ou sur cet ordinateur ou ce téléphone. Dans la liste, cochez des sauvegardes pour les restaurer, les télécharger, les copier ou les supprimer ; *Ajouter un fichier* en ajoute une de votre ordinateur. S'il y en a déjà 5, vous choisissez laquelle peut partir ; RESS n'en supprime jamais de lui-même. Réservé à un Administrateur, avec le module d'accès 1.2.9. Ne partagez pas le fichier |
| Importer (à partir du build 70) | Ouvre une sauvegarde avec votre propre code PIN ou demande sinon celui du fichier (5 erreurs = 15 minutes d'attente), montre chaque différence avec les paramètres actuels (ou *Aucune différence*) et demande *Êtes-vous sûr ?* ; rien ne change avant *Continuer*. La restauration depuis la liste fonctionne de la même façon. Lors de la première installation, *Importer une sauvegarde* figure sur chaque écran |
| Carte SD (à partir du build 73) | S'il y a une carte SD dans le Cerbo, RESS y enregistre chaque nuit après 02:00 une copie de votre historique. Vous voyez l'état, l'espace libre et la dernière copie. *Récupérer l'historique de la carte* ajoute seulement ce qui manque sur le Cerbo. *Retirer la carte SD* la prépare au retrait : attendez *Vous pouvez retirer la carte*. Si la carte a disparu, est illisible, non inscriptible ou pleine à 75%, un Administrateur reçoit une fenêtre après la connexion. RESS écrit seulement dans son propre dossier `ress-backups`. Une nouvelle carte se prépare une seule fois, voir [INSTALL.fr.md](INSTALL.fr.md#8-données-sauvegarde-et-suppression) Les graphiques de charge de la voiture (`laden_*.jsonl`) sont inclus à partir du module d'accès 1.3.0. **Conserver sur la carte SD** (à partir du build 78) : 1, 2, 5 ans (par défaut) ou *Illimité*, pour tout ce qui est sur la carte : historique, graphiques de charge et journal. Ensuite, le mois le plus ancien est effacé, plus tôt seulement si la carte est pleine à 90%. RESS n'efface jamais les sauvegardes. Vous voyez aussi quand la carte devrait être presque pleine. |
| Journal (à partir du build 74) | S'il y a une carte SD dans le Cerbo, RESS y tient un journal : chaque tentative de récupération des prix, chaque planning avec son motif, prévu et réalisé par quart d'heure, les mesures chaque minute, les ordres au Cerbo, les commandes, les paramètres modifiés, les redémarrages et les notifications. À partir du build 81, il y a aussi une ligne quand une charge est prévue mais que la batterie ne se charge toujours pas après 2 minutes. RESS écrit une fois par quart d'heure, dans `ress-backups/logboek/`. Avec le bouton *Journal*, vous choisissez un jour et un type de lignes et téléchargez un jour ou une période (31 jours au maximum à la fois). La durée de conservation se choisit avec la carte SD ; une année représente environ 150 Mo. Il ne contient ni codes PIN, ni clés, ni noms de compte, ni adresse. Sans carte, il n'y a pas de journal et rien ne change au pilotage. Uniquement pour un Administrateur, avec le module d'accès 1.2.9 |
| Source des statistiques | *Cerbo (mesures propres)* (par défaut) ou *VRM*. Avec Cerbo, VRM n'est utilisé que pour une période sans mesures propres |
| Conserver sur le Cerbo (avant *Remonter jusqu'à*) | 1, 3 ou 6 mois, 1 an (par défaut), 2 ou 5 ans, ou *Illimité*. Ensuite, le mois le plus ancien est effacé du Cerbo. Avec une carte SD insérée, seulement une fois que ce mois est sur la carte (à partir du build 78, avec le module d'accès 1.5.0) |
| Stockage maximal | 10, 25 (par défaut), 50 ou 100 Mo. Au-delà, le fichier mensuel le plus ancien est supprimé à chaque fois (jamais le mois en cours) et une notification apparaît |
| Stockage | utilisé (Mo et nombre de fichiers mensuels, avec une barre jusqu'au maximum), données les plus anciennes, taille prévue pour la durée choisie, quand le stockage devrait être presque plein, espace libre sur le Cerbo |
| Enregistrer | si le nouveau choix supprime des données, d'abord *Continuer ?* avec Oui/Non |
| Récupérer l'historique depuis VRM | 7, 30 ou 90 jours ou 1 an : complète les jours pour lesquels il n'y a pas encore de mesures propres (complètes) avec les valeurs au quart d'heure de VRM (pas la borne de recharge ni le SoC). Les mesures propres sont toujours prioritaires. Une requête par jour, 2 secondes d'intervalle. Sous le bouton, vous voyez la progression, ce qui ne va pas le cas échéant (par exemple un jeton refusé) et ensuite à partir de quelle date il y a des données |

La vérification de la durée et du maximum s'exécute après chaque quart d'heure terminé, chaque nuit à 00:20 et après Enregistrer.

**Écriture sûre** (à partir du build 73) : RESS écrit d'abord les paramètres et les statistiques dans un fichier temporaire, puis lui donne son vrai nom. En cas de coupure de courant, l'ancien fichier reste intact. Si un fichier est malgré tout illisible, il est conservé à part et jamais écrasé, avec une notification.

### 6.7 Actualisation

Détermine à quelle fréquence les écrans et l'application reçoivent de nouvelles données, et montre ce que cela consomme. La consommation par choix vient d'une mesure de votre propre installation.

| Partie | Fonctionnement |
| --- | --- |
| Tableau de bord et application | par page 5, 10, 15 ou 30 secondes, 1 ou 5 minutes (Paramètres à partir de 10 secondes). Un bouton ou un formulaire agit toujours immédiatement ; après un clic, la page s'actualise à pleine vitesse pendant 8 secondes |
| Actualiser seulement la page ouverte | activé par défaut : seule une page ouverte sur un écran reçoit des données. Une page que vous ouvrez est aussitôt à jour : après la connexion, toutes les pages sont préchargées une fois (environ 0,1 à 0,3 Mo) |
| App | suit les mêmes intervalles que le tableau de bord quand c'est possible : statut et borne par page, gros messages au plus toutes les 15 ou 60 secondes. Si rien n'est ouvert dans l'application, le statut part chaque minute et le reste toutes les 5 minutes. Une application plus ancienne garde le rythme du build 68. Les colonnes *Tableau* et *App* montrent la consommation par heure de la page ouverte |
| Internet | *Prévision solaire* toutes les 1, 2, 3, 4 ou 6 heures, le même réglage que dans la colonne 6. Les prix de l'électricité et le plan de vente pour VRM ont des heures fixes |
| Mesure et commande | fixe : mesure toutes les 5 secondes, commande des onduleurs toutes les 15 secondes. Cela se passe sur le Cerbo et ne consomme pas de données |
| Prévu par jour | indiquez combien d'heures le tableau de bord et l'application sont ouverts ; *Total du jour* est une estimation, avec *au plus* car la page la plus lourde compte |
| Enregistrer, Par défaut | *Par défaut* remplit les valeurs par défaut, *Enregistrer* les conserve |

### 6.8 Appareils externes

![Appareils externes](docs/readme/6e-apparaten.png)

La colonne 9 (à partir du build 78, Administrateur uniquement) affiche ce que mesure un appareil à vous, par exemple un ESP32 sur votre pompe à chaleur, votre ventilation ou un capteur au jardin.

- L'appareil s'annonce lui-même via MQTT sur le GX et indique quelles valeurs il a. Cliquez sur *Associer un appareil* et choisissez-le dans la liste. Les valeurs apparaissent ensuite, avec l'heure de la mesure. Dix appareils au maximum peuvent être associés.
- **Rien n'est commandé.** RESS affiche seulement les valeurs et ne les utilise pas dans le planning. Une valeur qui demande votre attention est en orange avec *attention*.
- RESS reconnaît de lui-même une pompe à chaleur avec ESPAltherma.
- Le même bloc contient *Niveau de batterie de la voiture (OBD2)* : la *Clé du lecteur* pour l'ESP32 et la durée de validité d'une mesure. Les dongles s'associent sur la page [Borne de recharge](#44-recharge-intelligente). Il faut le module d'accès 1.5.0.
- Vous construisez un appareil vous-même ? Les règles pour le firmware se trouvent dans [docs/apparaat-firmware.md](docs/apparaat-firmware.md) (en anglais).

## 7. Accès

Connexion au tableau de bord avec des **comptes**, un **code PIN** et, pour les administrateurs, un **code Authenticator** (Google ou Microsoft
Authenticator). La vérification a lieu sur le Cerbo, pas seulement dans le navigateur. Cela ne fonctionne qu'avec le **module d'accès** sur le
Cerbo ; l'installation et l'accès de secours sont décrits dans [INSTALL.fr.md](INSTALL.fr.md#6-module-daccès-connexion-facultatif). Sans module, ou tant que
l'interrupteur *Toegang* (accès) est désactivé (par défaut), le tableau de bord fonctionne comme toujours, sans connexion.

### 7.1 Écran d'accueil

![Connexion](docs/readme/7-inloggen.png)

- Toute personne non connectée reçoit l'écran d'accueil *RESS dashboard – Choisissez votre compte* avec une tuile par compte actif
  (les invités seulement si *Autoriser les comptes invités* est activé). L'écran d'accueil suit la langue du tableau de bord.
- Trois rôles : **Administrateur** (tout, y compris Paramètres et Accès), **Utilisateur** (consulter et commander, pas de Paramètres) et
  **Invité** (consultation seule).
- Administrateur : d'abord le code à 6 chiffres de l'Authenticator (si *Activer Authenticator* est activé), puis le code PIN.
  Utilisateur et invité : seulement le code PIN. Si *Demander le code PIN* est désactivé, choisir un compte suffit.
- 5 codes ou codes PIN erronés = ce compte bloqué 15 minutes (cadenas dans la liste Comptes).
- Une session reste valide tant que le tableau de bord est ouvert (jusqu'à 1 heure après le dernier contact). Sous le texte de build du
  menu latéral figure qui est connecté.
- Un invité voit tout, mais les boutons, interrupteurs et formulaires sont gris (*Lecture seule* dans le menu latéral). Le Cerbo rejette
  les commandes d'un invité, même si quelqu'un contourne le navigateur. Le choix de la langue et les périodes de Statistiques fonctionnent.
- Un utilisateur ne voit pas *Paramètres* dans le menu latéral ; le Cerbo rejette les commandes des widgets de Paramètres par un
  utilisateur (liste dans l'onglet 0, *Toegang: taal, kijken en meldingen*).
- **Première connexion** (à partir du build 76, module d'accès 1.4.0) : pour un compte créé par un administrateur, vous choisissez d'abord votre propre code PIN, votre date de naissance et l'une des cinq questions de sécurité.
  Pour un compte existant, RESS demande seulement les données de récupération ; *Plus tard* permet de passer. Un invité peut les laisser vides.
- **Code PIN oublié ?** (à partir du build 76) se trouve sous le code PIN, aussi sur l'écran de verrouillage. Si la date de naissance et la réponse sont toutes deux correctes, vous choisissez tout de suite un nouveau code PIN. L'ancien n'est plus valable et les autres appareils
  doivent se reconnecter. En cas d'erreur, RESS ne dit pas laquelle des deux données est fausse. 3 erreurs = une heure d'attente, puis 3 autres dans la journée = uniquement via un administrateur. La connexion normale continue de fonctionner.
  - *Je ne m'en souviens plus* : tous les administrateurs reçoivent une fenêtre et une barre en haut de chaque page. Celui qui clique sur *Vers les comptes* s'en charge ; chez les autres, la notification disparaît pendant 15 minutes. *Créer un code PIN provisoire*
    affiche une seule fois un code à 6 chiffres, que vous transmettez vous-même. Il fonctionne 24 heures au plus, jusqu'à ce que l'utilisateur ait choisi son propre code PIN.
  - Un administrateur ne peut le faire seul que si l'Authenticator est activé, et alors avec un code en plus. Sinon, un autre administrateur crée le code PIN provisoire, ou cela passe par Node-RED : voir [INSTALL.fr.md](INSTALL.fr.md#6-module-daccès-connexion-facultatif).
  - La date de naissance et la réponse sont conservées ensemble sous forme d'une seule empreinte (hash). Personne ne peut les relire, elles ne figurent pas dans le journal et ne sont pas incluses dans une sauvegarde. Une sauvegarde nécessite toujours le code PIN avec lequel elle a été créée.
- **Demander l'accès** (si *Autoriser les demandes d'accès* est activé) : lien sous les comptes. Formulaire avec nom, code PIN (2x)
  et une explication (facultative). La demande est un compte inactif jusqu'à ce qu'un administrateur l'approuve ou la refuse ; elle n'expire pas.
  Au plus 3 demandes ouvertes, 1 par 10 minutes par appareil, elles comptent dans les 10 comptes. Chaque demande apparaît dans les notifications.
- En bas de l'écran d'accueil figure `RoboSoftNL 2026 © · Pre-release 1.0.0 · Build N · Release JJ-MM-AAAA` (à partir du build 64, avec le module d'accès 1.2.4 ; avec un module plus ancien seulement `RoboSoftNL 2026 ©`).
- **Importer une sauvegarde** (à partir du module d'accès 1.2.7) : affiché jusqu'à la première connexion d'un Administrateur. Vous vous connectez d'abord comme Administrateur, puis l'écran d'importation s'ouvre tout seul. À partir du build 76, sur un Cerbo vide, RESS demande lui-même si vous voulez restaurer une sauvegarde trouvée (Cerbo, carte SD ou clé USB), puis, après la connexion, si l'historique de la carte SD peut aussi être récupéré.
- **Voir la démo** (à partir du module d'accès 1.2.6) : ouvre la démo avec des données inventées, sans code PIN. Le lien n'apparaît que si `ress-dashboard-demo.html` se trouve à côté du module sur le Cerbo, voir [INSTALL.fr.md](INSTALL.fr.md#6-module-daccès-connexion-facultatif).

### 7.2 Verrouiller et Se déconnecter

- En bas du menu latéral, sous *Paramètres*, se trouvent deux boutons (seulement quand quelqu'un est connecté) :
  - **Verrouiller** (bleu) : le tableau de bord passe à l'écran de verrouillage du même utilisateur. Seul le code PIN est nécessaire,
    pas besoin de choisir un compte. S'il n'y a eu aucune activité depuis plus d'**1 heure**, d'abord aussi le code Authenticator (s'il est activé).
    Les codes PIN erronés comptent pour le blocage (5 erreurs = 15 minutes). Après 12 heures de verrouillage, la session expire.
  - La même chose avec **2x flèche droite**, en maintenant le second appui une demi-seconde.
  - **Autre compte** (à partir du module d'accès 1.2.5) figure sous chaque saisie de code PIN ou Authenticator, aussi sur l'écran de verrouillage. Il y
    déconnecte l'utilisateur verrouillé et affiche le choix du compte ; la connexion passe ensuite par tous les contrôles habituels.
  - **Déconnecter Administrateur**, **Déconnecter Utilisateur** ou **Déconnecter Invité** (rouge) : demande *Êtes-vous sûr ?* avec **Oui** / **Non** ; Oui termine la session et affiche l'écran d'accueil.
- **Code Authenticator mémorisé** : après un code correct, le Cerbo s'en souvient pour ce navigateur et ce compte (cookie `ress_code`).
  Se déconnecter et se reconnecter, ou déverrouiller, dans **l'heure suivant la dernière activité** ne demande alors que le code PIN.
  Autre appareil ou navigateur, autre compte, plus d'1 heure d'inactivité, un nouveau code PIN ou un autre rôle = de nouveau le code.
- **Verrouillage automatique** après la durée de *5. Accès* sans activité (cliquer, taper, bouger, faire défiler). Un
  tableau de bord invisible compte comme aucune activité : l'ordinateur verrouillé manuellement ou automatiquement, économiseur d'écran,
  autre onglet ou réduit. Après la mise en veille, la durée de veille compte. Le Cerbo le suit aussi lui-même, cela
  fonctionne donc aussi quand le navigateur est fermé ou en veille.
- Tant que le tableau de bord est verrouillé, le navigateur ne reçoit aucune donnée et le Cerbo refuse toute commande.
- Le verrouillage ne fonctionne qu'avec *Demander le code PIN* activé (sinon il n'y a rien pour déverrouiller) ; le bouton est alors masqué.

### 7.3 Paramètres > 5. Accès

| Partie | Fonctionnement |
| --- | --- |
| Demander le code PIN | Demande le code PIN à la connexion. Ne peut être désactivé que si l'Authenticator est désactivé. |
| Activer Authenticator | Les administrateurs confirment avec un code Authenticator. Possible seulement si au moins un code est associé ; active aussi *Demander le code PIN*. |
| Comptes | Fenêtre avec Nom, Rôle, Actif (interrupteur), Dernière utilisation et ✎ (modifier). En haut le bloc **Demandes** (orange) avec nom, date, explication, un choix de rôle (Invité, Utilisateur ou Administrateur), **Approuver** et **Refuser**. *Nouveau compte* : nom, Administrateur, Utilisateur ou Invité, code PIN (4 à 8 chiffres, 2x, avec œil), Actif. En modification : code PIN vide = ne pas changer. Au plus 10 comptes ; il doit toujours y avoir au moins un administrateur actif. |
| Créer un code PIN provisoire (à partir du build 76) | Dans la fenêtre Comptes, sous *Code PIN oublié* ou via ✎. Pour votre propre compte, un autre administrateur doit le faire. |
| Autoriser les comptes invités | Tous les invités activés ou désactivés d'un coup (désactivé = invités déconnectés immédiatement). |
| Demandes | Ouvre la fenêtre Comptes ; le nombre orange est le nombre de demandes ouvertes. |
| Autoriser les demandes d'accès | Affiche le lien *Demander l'accès* sur l'écran d'accueil (désactivé par défaut). Les demandes existantes restent si vous le désactivez. |
| Verrouiller automatiquement après | Liste : 5, 10, 15 (par défaut), 30 ou 60 min, ou Jamais (seulement avec le bouton). Ne fonctionne qu'avec *Demander le code PIN* activé. |
| Modifier Authenticator | Fenêtre avec au plus 5 codes QR : *Code QR x sur y* avec date, libellé, Nouveau/Précédent/Suivant/Supprimer. Un nouveau code affiche le code QR et la clé ; après *Associer* avec un code de l'app, il devient **Actif** et le code QR n'est plus visible. *Fermer la fenêtre* conserve le libellé et affiche les modifications pendant 5 secondes. Coche verte = au moins un code associé. |
| Installer / mettre à jour le module (à partir du build 70) | Apparaît si le module d'accès manque sur le Cerbo ou est plus ancien que 1.5.1. S'il est plus ancien, le tableau de bord ouvre aussi de lui-même *Paramètres* avec une fenêtre (Administrateur uniquement ; *Plus tard* la ferme jusqu'à la prochaine ouverture du tableau de bord ; une fois le module placé, ce bouton s'appelle *Fermer*). Installe le module en un clic, avec une sauvegarde de l'existant, ou montre les étapes via SSH. Ensuite, désactiver puis réactiver Node-RED une fois sur le GX. |
| Installer le fichier QR (à partir du build 78) | Apparaît si le module est bon, mais que le fichier pour les codes QR manque sur le Cerbo. Un clic le remet en place. |

En bas figure un résumé (nombre de comptes, administrateurs, utilisateurs, invités, Authenticators associés, demandes ouvertes, sessions verrouillées) et qui est connecté.
Si l'accès est désactivé, les interrupteurs sont gris avec une explication ; vous pouvez déjà préparer Comptes et Authenticator.
Seul un administrateur peut modifier ceci. Chaque modification apparaît dans les *Dernières notifications*.

### 7.4 Node-RED, onglet 0. Toegang

- **0.0 Hoofdschakelaar RESS** (interrupteur principal RESS, à partir du build 69) : *RESS AAN* / *RESS UIT* (activé/désactivé), voir [Interrupteur principal RESS](#interrupteur-principal-ress).
- **0.1 Toegang aan of uit (accès activé ou non, connexion)** : *Toegang AAN* / *Toegang UIT* (accès activé/désactivé, par défaut DÉSACTIVÉ). ACTIVÉ n'est possible qu'avec un administrateur actif.
  C'est aussi l'**accès de secours** quand le tableau de bord n'est plus joignable.
- **0.2 Interrupteurs** : *Pincode vragen* (demander le code PIN), *Authenticator* et *Gastaccounts* (comptes invités) ACTIVÉ/DÉSACTIVÉ, avec les mêmes règles que le tableau de bord.
  Les états figurent en statut de nœud sous les fonctions. *Automatisch vergrendelen* (verrouillage automatique) affiche la durée choisie et le nombre de sessions
  verrouillées ; *Vergrendelen na 15 min* / *Vergrendelen nooit* permettent aussi de le régler ici.
- **0.3 Liaison** : transmet la langue à l'écran d'accueil, indique quels widgets les invités peuvent utiliser et lesquels seulement les administrateurs
  (Paramètres), et place les notifications du module dans la liste des notifications.

### 7.5 Comptes depuis l'app

| Topic | Sens | Contenu |
| --- | --- | --- |
| `robosoft/ress/accounts/lijst` | vers l'app (retained) | `accounts` (id, naam, rol, actief, laatst, geblokkeerdMin), `aanvragen` (id, naam, toelichting, aangevraagd), `aanvragenToestaan`, `rollen`, `gast`, `toegang`, `pincode`, `auth` |
| `robosoft/ress/accounts/opdracht` | depuis l'app | `actie` (nieuw, wijzig, actief, verwijder, goedkeuren, afwijzen), `id`, `naam`, `rol` (beheerder, gebruiker, gast), `pincode`, `actief`, `ref` et `beheerder` {`naam`, `pincode`} |
| `robosoft/ress/accounts/antwoord` | vers l'app | `ok`, `fout`, `actie` (aussi `pincode`), `ref`, avec `pincode` aussi `geblokkeerdMin` et `over` |
| `robosoft/ress/accounts/inloggen` | depuis l'app | `id` ou `naam`, `pincode`, `code` (administrateur si *Activer Authenticator* est activé), `apparaat`, `ref` ; avec `alleenCode` = true vérifier seulement le code, puis envoyer `bewijs` avec le code PIN (module 1.2.3) |
| `robosoft/ress/accounts/inloggen/antwoord` | vers l'app | `ok`, `fout`, `id`, `naam`, `rol`, `code` (le code était nécessaire), `alleenCode`, `bewijs` (après un code correct, valable 5 minutes), `geblokkeerdMin`, `over` (tentatives restantes), `ref` |
| `robosoft/ress/accounts/pincode` | depuis l'app | changer son propre code PIN : `id` ou `naam`, `oud`, `nieuw` (4-8 chiffres), `apparaat`, `ref` ; réponse sur `accounts/antwoord` |
| `robosoft/ress/toegang/gast` | depuis l'app | `aan` (true/false), `ref` et `beheerder` {`naam`, `pincode`} |

Chaque commande de l'app doit inclure le nom et le code PIN d'un administrateur actif (compte pour le blocage). Seulement tant qu'il
n'y a pas encore d'administrateur actif, l'app peut créer le premier sans vérification. Les codes PIN peuvent seulement être définis, jamais
relus. La connexion et le changement de son propre code PIN fonctionnent sans administrateur, avec le même blocage que l'écran d'accueil (5 erreurs =
15 minutes, partagé avec le tableau de bord) ; ils fonctionnent aussi quand l'accès est désactivé. Un code PIN modifié s'applique immédiatement, aussi sur
le tableau de bord (qui y est connecté avec ce compte doit se reconnecter). En direct seulement : sans connexion au Cerbo, aucune modification.
Demander l'accès n'est possible que sur l'écran d'accueil du tableau de bord, approuver et refuser aussi dans l'app. L'app est un projet distinct : [RESS-App](https://github.com/Robje72/RESS-App).

---

## En coulisses : comment RESS calcule

### Basculer entre DESS et RESS

- **DESS activé :** DESS Mode 1 vers le GX, le *SoC minimum DESS* vers `MinimumSocLimit`, la consigne réseau sur la
  *consigne neutre* (pour qu'aucune ancienne consigne RESS ne reste), et un éventuel mode manuel se termine.
  Ensuite RESS n'écrit plus rien dans la consigne et le MinSoC.
- **DESS désactivé :** DESS Mode 0 et RESS reprend le pilotage (récupération des prix, calcul des blocs, envoi toutes les 15 s).
- Si DESS est modifié dans VRM ou sur le GX, l'onglet 1.0 le remarque via `/Settings/DynamicEss/Mode` et le
  tableau de bord suit. Après un basculement propre, l'état relu est ignoré pendant 10 s, pour qu'une ancienne valeur n'annule pas le choix.

### Heures solaires et planning de vente vers VRM

Chaque nuit à 00:05 (et au démarrage ou après une modification), l'onglet 1.0 calcule le lever et le coucher du soleil pour
l'emplacement réglé (algorithme standard de position du soleil, hauteur du soleil −0,833°). Le lever est arrondi **vers le haut** et le coucher
**vers le bas** au quart d'heure. Avec le bonus solaire activé, le planning de vente ressemble à ceci :

| De | À | Formule |
| --- | --- | --- |
| 00:00 | lever du soleil | vente |
| lever du soleil | coucher du soleil | vente avec bonus solaire |
| coucher du soleil | 00:00 | vente |

Ce planning part pour tous les jours de la semaine en tant que `sellPriceFormulaSchedule` vers l'API VRM (`PATCH …/dynamic-ess-settings`).
Si le jeton et l'ID de site ne sont pas encore chargés juste après le démarrage, le flow attend jusqu'à 60 s. Une erreur (par exemple HTTP 401/403 :
jeton ou ID de site invalide) apparaît dans les notifications.

### Récupération des prix

- La source est réglable dans [6.5 API](#65-api) (par défaut EnergyZero).
À partir du build 63 :

| Moment | Aujourd'hui | Demain |
| --- | --- | --- |
| Démarrage de Node-RED | récupérer si les prix manquent (ou si ce sont des prix horaires) | entre 13:00 et 21:00 une tentative immédiate ; après 21:00 aussi une tentative si les prix au quart d'heure manquent |
| 00:00 – 13:00 | rien, sauf si les prix manquent | rien (état *récupéré à partir de 13:00*) |
| 06:00 | prix horaires parce que les prix au quart d'heure n'étaient pas arrivés hier à 21:00 : encore une tentative | – |
| 13:00, 14:00 … 21:00 | 13:00 : encore des prix horaires ? Alors encore une (dernière) tentative | chaque heure pleine, jusqu'à ce que les prix au quart d'heure soient arrivés |
| *Recalculer*, *Enregistrer* | récupérer immédiatement | récupérer immédiatement, seulement à partir de 13:00 |

- Si la source répond à la demande des prix au quart d'heure par 404 *prices do not span the whole requested date* (pas encore publiés), les
  **prix horaires** sont récupérés une fois (chaque heure = 4 quarts d'heure au même prix) et utilisés pour la planification. Si les
  prix au quart d'heure arrivent plus tard, ils remplacent les prix horaires et la planification est refaite (à partir du quart d'heure en cours).
- Toujours pas de prix au quart d'heure à 21:00 : notification *les prix horaires restent, encore une tentative à 06:00*. Si 06:00 échoue aussi : encore une
  à 13:00 ; ensuite la journée reste en prix horaires. Prix au quart d'heure finalement arrivés : notification *finalement arrivés, planification renouvelée*.
- Le fait qu'un jour ait des prix horaires ou au quart d'heure est stocké dans la table de prix elle-même (`uurprijs` par quart d'heure), donc connu aussi après un redémarrage.
- Une erreur réseau ou une autre erreur pour *demain* compte comme une tentative ; l'heure pleine suivante est la répétition.
- En cas d'erreur pour *aujourd'hui* sans prix : 3 tentatives par tour avec 5 minutes d'intervalle, 45 minutes d'attente après un tour échoué,
  au plus 3 tours (9 tentatives, environ 2 heures). À partir du build 74, RESS continue ensuite tous les quarts d'heure jusqu'à ce que les prix soient là.
- **Après un redémarrage (build 74)**, les prix d'aujourd'hui et de demain sont là tout de suite : RESS les conserve dans `ress_geheugen.json`, avec la prévision solaire, un mode manuel, l'objectif du bloc de charge en cours et les 50 dernières notifications.
  Les tarifs sont calculés avec vos formules actuelles. Si vous changez de source de prix, RESS récupère tout à nouveau.
- **Surveillance (build 74).** Chaque minute, RESS vérifie que les prix et la prévision solaire sont là. S'il manque quelque chose, *RESS*, *Statistiques* > Demain et les dernières notifications disent ce qui manque, pourquoi, quand a lieu la prochaine tentative et ce que RESS fait entre-temps.
  Pour demain, la notification vient à partir de 15:00. Une fois résolu, une notification indique qu'ils sont arrivés.
- Jusqu'au build 62 inclus, aujourd'hui et demain étaient demandés chaque heure (aussi la nuit), chaque jour à 16:30, et avec des prix horaires toutes les 15 minutes jusqu'à 21:00.
- Seuls les quarts d'heure qui tombent vraiment ce jour-là sont utilisés. Les jours de changement d'heure, il y en a 92 ou 100.
- Chaque nuit à 00:15, les tables antérieures à hier sont nettoyées.

Par quart d'heure sont calculés : **achat** = formule achat(p), **vente** = formule vente(p), ou avec bonus solaire entre
le lever et le coucher du soleil si le bonus solaire est activé.

### Planning continu (à partir du build 61)

Le nœud *Doorlopende planning (vandaag en morgen)* (planning continu, aujourd'hui et demain) de l'onglet 2.0 recalcule après chaque nouvelle table de prix, après *Recalculer* et toutes les
5 minutes. L'ancienne planification par jour (jusqu'au build 60 inclus) a été supprimée dans le build 77.

1. **Ligne de temps** : tous les quarts d'heure avec un prix du quart d'heure actuel au dernier prix connu, par-delà minuit. À partir du build 69, la ligne de temps couvre toujours 48 heures : les quarts d'heure
   sans prix reçoivent le prix moyen de la même heure. RESS n'y charge que pour la maison, jamais pour la revente.
2. **Départ** : le SoC actuel et la capacité batterie (mesurée si récente).
3. **Par quart d'heure** trois choix, avec ce qui se passe alors :

| Choix | Batterie | Limites |
| --- | --- | --- |
| Charge | toute la consigne de charge (jour/nuit) entre ; la maison et la perte de rendement viennent du réseau. Moins seulement si limite de raccordement − consommation + soleil est plus serrée (à partir du build 63 ; avant consigne de charge + soleil − consommation, fois le rendement) | jusqu'au *SoC maximum en charge* ; pas de quart d'heure de charge séparé pour moins d'un quart de quart d'heure |
| Décharge | consigne de décharge + consommation − soleil sort | jusqu'au *SoC minimum en décharge* (avec *Toujours garder assez pour la maison* : jusqu'à la limite basse ci-dessous) |
| Veille | soleil − consommation entre ou sort | entre le *SoC minimum en veille* et 100% |

   Coûts : achat × prix d'achat, injection × prix de vente ; rendement √(rendement) en charge et en décharge ; par kWh
   déchargé le coût d'usure et l'écart de cycle minimal. Soleil d'après la prévision solaire, consommation = moyenne du même quart d'heure
   sur les 7 derniers jours (mesures propres ; sinon la consommation de nuit).
4. **Meilleure suite de choix** sur toute la ligne de temps (programmation dynamique sur l'énergie dans la batterie, pas de 0,1 kWh).
   L'énergie restante à la fin compte au prix d'achat le plus bas, pour ne pas charger pour après la fin de la ligne de temps. Si une suite laissait la batterie passer sous le minimum alors que la maison a besoin de courant, cela compte lourdement : le planificateur préfère alors charger plus tôt.
5. **Vérification par cycle** : décharge seulement si vente nette (moyenne) − prix de charge (moyen) ≥ écart de cycle minimal
   et si au moins 1 kWh est déchargé ; sinon cette partie devient veille et le calcul est refait.
6. **Objectif de charge** : le SoC prévu le plus haut, limité au *SoC maximum en charge*. Le paramètre *Objectif de charge sans décharge* a été supprimé dans le build 64.
   Le prix de l'énergie dans la batterie est la moyenne pondérée de ce qui a été chargé (à partir du build 64).
7. **Quart d'heure en cours** : garde le choix du calcul précédent.
8. **Planning calme** (à partir du build 81) : la répartition précédente est recalculée avec le SoC, les prix et les prévisions du moment. Si la nouvelle est plus avantageuse de moins que *Changer l'heure de début à partir de* au total, la précédente reste. Une batterie qui risque de se vider pèse lourd, et dans ce cas le planning change bien.
9. **Puissance de charge atteinte** (à partir du build 81) : si la batterie se charge en pratique plus lentement que la consigne de charge, le planning calcule avec la puissance mesurée. Elle vient des 7 derniers jours, séparément pour le jour et la nuit, et demande au moins 3 quarts d'heure de charge. Le pilotage continue de demander la puissance réglée.

**Sortie.** `planning_doorlopend` (par quart d'heure et par cycle) et, pour le pilotage, les graphiques et l'app, le format
connu par date (`stroomprijzen_blokken_dd-mm-jjjj`). Un cycle passant minuit figure dans les deux jours. Le bloc de charge a
une liste de quarts d'heure de charge : le pilotage ne charge que dans ces quarts d'heure et est en veille entre eux (sans recharge complémentaire).
Les blocs de veille ne chevauchent jamais un quart d'heure de charge ou de décharge d'un autre cycle.

### Limite basse après la décharge

À partir du build 63, chaque cycle avec décharge reçoit une **limite basse** : le SoC auquel la décharge vers le réseau s'arrête, pour que la batterie
puisse ensuite couvrir la maison jusqu'à la prochaine charge.

- **Consommation domestique après la décharge** : du dernier quart d'heure de décharge au premier quart d'heure de la charge suivante, par quart d'heure
  consommation × (1 + marge) − soleil ; le plus grand déficit en chemin compte (le soleil entre-temps recharge la batterie).
- **Interrupteur désactivé** (par défaut) : limite basse = le SoC prévu après la décharge + la consommation supplémentaire due à la marge. Le planificateur a
  alors déjà choisi par kWh entre injecter et garder.
- **Interrupteur activé** : limite basse = *SoC minimum en veille* + consommation domestique (avec marge) / capacité, et le planificateur en tient compte aussi.
- Jamais inférieure au *SoC minimum en décharge*.
- Dans `stroomprijzen_blokken_*` : `ontlaad_blok.ondergrens_soc_pct`, `huis_kwh`, `huis_tot` et par quart d'heure de décharge `verbruik_kwh`.

### Pilotage toutes les 15 secondes

Toutes les 15 secondes, l'onglet 2.0 détermine le mode (si DESS est désactivé). Ordre :

1. **Mode manuel actif ?** Alors ce mode (voir 1.2).
2. **Une session d'apprentissage de la batterie est en cours ?** Alors charge, décharge ou repos selon la session (voir [5.1](#51-santé-de-la-batterie)).
3. **Dans un bloc de charge, ou en recharge complémentaire ?** Charge avec la puissance de jour ou de nuit, MinSoC = *SoC minimum en charge*.
4. **Dans un quart d'heure de décharge ?** Décharge (voir [Pilotage de décharge en direct](#pilotage-de-décharge-en-direct)).
5. **Dans un bloc de veille ?** Veille.
6. Sinon : **veille** avec *Aucun bloc actif* (ou *Aucun planning pour <date>* s'il n'y a pas de prix).

**Jour ou nuit :** le jour va du *Mode jour* au *Mode nuit*, la nuit le reste. Cela détermine quelle puissance de charge et de décharge s'applique.

Ensuite les limites de l'onduleur sont réglées (voir ci-dessous). La consigne, le MinSoC et les limites ne partent vers le GX (`/Settings/CGwacs/AcPowerSetPoint` et
`/Settings/CGwacs/BatteryLife/MinimumSocLimit`) que s'ils **diffèrent de la valeur actuelle sur le GX**.

### Charge et décharge via les limites de l'onduleur

RESS pilote la puissance de la batterie non seulement avec la consigne réseau, mais aussi avec les limites du GX. La charge passe
depuis le build 40 par le **courant de charge max DVCC** (`/Settings/SystemSetup/MaxChargeCurrent`) : si DVCC est actif (toujours avec un
BMS via bus CAN), le Cerbo ignore *MaxChargePower*.

| Mode | Consigne réseau | Courant de charge max DVCC (`MaxChargeCurrent`) | Puissance max de l'onduleur (`MaxDischargePower`) |
| --- | --- | --- | --- |
| Charge | la **limite de raccordement** (p. ex. 13750 W) | charge jour/nuit max / tension batterie, arrondi en A (au plus le plafond ; nouvelle valeur seulement à 3 A d'écart) | plafond |
| Décharge | −puissance de décharge, plus la puissance solaire (voir ci-dessous) | plafond | la consigne réseau, au plus le plafond |
| Veille / pas de bloc | consigne de veille | plafond | plafond |
| Dynamic ESS activé | (pas par RESS) | retour au plafond une fois | retour au plafond une fois |

Un plafond n'est repris du Cerbo que si RESS n'a pas écrit cette valeur lui-même et que la dernière écriture date de plus
de 60 s.

En charge, le réseau peut donc fournir jusqu'à la limite de raccordement : la maison reçoit ce dont elle a besoin et la batterie charge exactement
à la puissance réglée. Le mode actif affiche alors par exemple `accu max 109A (~5982W), net tot 13750W` (batterie max, réseau jusqu'à). Si un plafond est
encore inconnu, le pilotage fonctionne comme avant le build 38, seulement avec la consigne réseau. Une limite n'est écrite
que si elle change, et pas la même valeur à nouveau dans les 60 s (le réglage est stocké dans la mémoire flash du Cerbo).

<a id="décharge-avec-soleil"></a>**Décharge avec soleil.** Pendant la décharge, le Multi maintient le réseau sur la consigne réseau. Sans
ajustement, le soleil prendrait en charge une partie de l'injection et la batterie resterait plus pleine que prévu. C'est pourquoi, dans un
quart d'heure de décharge, la puissance solaire actuelle (MPPT plus AC-PV, groupe 2.8) s'ajoute **en plus** de la puissance batterie prévue :

> consigne réseau = −min(limite de raccordement, injection max GX, puissance batterie prévue + puissance solaire)

La puissance solaire est arrondie à 250 W et n'est ajustée qu'à partir de 500 W d'écart (moins d'écritures). Une mesure solaire
de plus de 2 minutes ne compte pas.

**Ne pas décharger la batterie dans la voiture.** Si la voiture charge (plus de 500 W) et qu'il n'y a pas de bloc de charge ou de décharge, la consigne
réseau augmente de la puissance de la borne (arrondie à 250 W, au plus la limite de raccordement).

### Recharge complémentaire jusqu'à la CVL

Un SoC de 100% ne signifie pas encore que la batterie est vraiment pleine. Après un bloc de charge, RESS continue donc de charger jusqu'à ce que la tension de la batterie
soit restée **2 minutes** à la tension de charge (CVL) du JK-BMS (marge 0,05 V), par exemple 57,00 V. Conditions :

- le bloc de charge vient de se terminer, il n'y a pas de mode manuel et le *SoC maximum en charge* vaut 100% ;
- le JK-BMS fournit une tension et une CVL récentes (les 2 dernières minutes) ;
- la *Durée de charge max à 100% de SoC* est supérieure à 0.
- la batterie a atteint *Poursuivre la charge dès SoC* (à partir du build 75, 100 % par défaut). Si la planification s'arrête avant, par exemple à 80 %, il n'y a pas de charge prolongée.

La recharge complémentaire s'arrête quand la batterie est pleine, quand un quart d'heure de décharge commence, en mode manuel ou après la durée maximale.
Si la batterie n'est alors pas encore pleine, la durée maximale est **prolongée de 15 minutes** (jusqu'à 240 min au plus) et enregistrée :
le flow apprend ainsi combien de temps votre batterie a besoin. Chaque début, fin et prolongation apparaît dans les notifications.
Si *Ajuster la durée de charge automatiquement* est désactivé (à partir du build 75), votre durée maximale reste et Paramètres > 4 n'affiche que le conseil.

### Consommation de nuit

Du début du mode nuit au début du mode jour, l'onglet 2.0 mesure une fois par minute la consommation domestique (L1 + L2 + L3, `/Ac/Consumption`).
Les minutes pendant lesquelles la voiture charge (et jusqu'à 2 minutes après) ne comptent pas. Au début du mode jour, la moyenne en kW est
enregistrée, si au moins 30 minutes ont été mesurées ; sinon la valeur précédente reste. Paramètres > 1 utilise cette consommation de nuit
pour *Borne max*. Vous pouvez la modifier vous-même ; le lendemain matin elle est remesurée. À
l'enregistrement, le champ n'écrase une mesure plus récente que si vous avez modifié la valeur vous-même.
Si *Ajuster la consommation nocturne automatiquement* est désactivé (à partir du build 75), le champ ne change plus tout seul et la valeur mesurée s'affiche en dessous.

### SoC maximum en charge

Si le *SoC maximum en charge* est inférieur à 100%, la charge s'arrête dès que le SoC atteint cette valeur (veille). Dans un bloc de charge
prévu, la charge n'est à nouveau autorisée que lorsque le SoC descend **2% sous le maximum** (hystérésis). La charge manuelle s'arrête
définitivement au maximum. Pour le bloc de charge quotidien sans décharge, il n'y a pas d'hystérésis : après l'objectif de charge,
la batterie reste en veille jusqu'à la fin des quarts d'heure de charge consécutifs. Le prochain quart d'heure de charge prévu charge de nouveau, même si RESS
l'a ajouté plus tard au même bloc de charge (build 79).

### Pilotage de décharge en direct

Avec une capacité batterie supérieure à 0 et un SoC connu, la décharge est redistribuée à partir de la fin du
bloc de charge (sans bloc de charge : un quart d'heure avant le premier quart d'heure de décharge), une fois toutes les 5 minutes et à chaque nouveau quart d'heure.
Le SoC lui-même est surveillé à chaque tour :

> énergie disponible (kWh) = capacité × (SoC en direct − limite basse) / 100 − consommation domestique prévue dans les quarts d'heure de décharge restants

La limite basse est celle du cycle (voir [Limite basse après la décharge](#limite-basse-après-la-décharge)), au moins le *SoC minimum en décharge* ;
pendant la décharge c'est aussi le MinSoC sur le Victron. Quand la limite basse est atteinte, la veille suit (*ONTLADEN gestopt bij xx%:
rest bewaard voor het huis*, décharge arrêtée à xx% : le reste est gardé pour la maison). Jusqu'au build 62 inclus, c'était ici le SoC minimum en décharge, sans la consommation domestique.

1. Pour chaque quart d'heure de décharge restant : énergie maximale = pleine puissance de décharge de ce quart d'heure (jour ou nuit) × 0,25 heure
   (pour le quart d'heure en cours seulement la partie restante).
2. L'énergie disponible est d'abord attribuée aux quarts d'heure les **plus chers**, à pleine puissance.
3. Le quart d'heure où l'énergie s'épuise reçoit le reste : **décharge plus lente** (puissance arrondie à 50 W).
4. Les autres quarts d'heure ne reçoivent rien : **veille**, et le MinSoC est réglé sur le SoC actuel (pas plus haut que le
   MinSoC de veille, pas plus bas que le MinSoC de décharge), pour que la consommation domestique ne vide pas la batterie et que le GX ne recharge pas depuis le réseau.
5. S'il y a plus d'énergie que prévu (par exemple grâce au soleil après le bloc de charge), chaque quart d'heure prévu décharge à pleine
   puissance. Le planning tient compte de ce qui reste : il recalcule toutes les 5 minutes et peut ajouter des quarts d'heure.

En dessous de 100 W, il n'y a pas de décharge. À la fin de chaque bloc de charge, le SoC est comparé à l'objectif ; à 3% ou plus
trop bas, une notification suit et cette répartition veille à ce que l'énergie disponible aille aux quarts d'heure les plus chers.

### Capacité effective de la batterie

L'onglet 2.0 mesure la capacité réelle : l'énergie entrant ou sortant de la batterie (puissance × temps) divisée par la variation de SoC.

> mesure (kWh) = |énergie| / (|écart de SoC| / 100), après chaque écart de SoC de 5% dans le même sens
>
> nouvelle valeur = 0,7 × valeur précédente + 0,3 × mesure, limitée à 50–120% de la capacité réglée

Une mesure est valable 48 heures. Si le sens change ou si la puissance disparaît plus de 60 s, la mesure recommence.

---

## Sécurité et fail-safes

| Situation | Ce que fait RESS |
| --- | --- |
| SoC inconnu, plus vieux que 60 s ou **figé** | pas de décharge (veille) |
| SoC figé | le SoC ne change pas alors que plus de max(1 kWh, 4% de la capacité) est entré ou sorti de la batterie. La charge à 99–100% ne compte pas (absorption). Notification *Lecture SoC figée* |
| Mode charge avec consigne négative, mode décharge avec consigne positive, ou une consigne qui n'est pas un nombre | **consigne de sécurité** vers le GX + notification |
| Consigne supérieure à la limite de raccordement | limitée à ± limite de raccordement |
| Limite d'onduleur invalide (pas −1 et hors 0–30000 W) | non écrite |
| MinSoC inférieur à 5, supérieur à 100 ou pas un nombre | **MinSoC de sécurité** |
| Première installation non terminée (à partir du build 70) | veille à −50 W, ni charge ni décharge ; les boutons et les commandes de l'application sont refusés |
| Paramètres manquants alors que DESS est sûrement désactivé | consigne de sécurité et MinSoC de sécurité |
| DESS s'active | consigne sur neutre, MinSoC sur SoC minimum DESS |
| Saisie invalide dans le tableau de bord | rien n'est enregistré, notification avec toutes les erreurs |

### Interrupteur principal RESS

![RESS est désactivé](docs/readme/7b-ress-uit.png)

À partir du build 69, le groupe **0.0 HOOFDSCHAKELAAR RESS** se trouve en haut de l'onglet *0. Toegang*, avec *RESS AAN* (activé) et *RESS UIT* (désactivé). L'état est conservé après un redémarrage (`ress_hoofdschakelaar.json`).

- **Désactivé** : RESS ne commande, ne planifie et ne télécharge plus rien. La consigne réseau, le MinSoC, la puissance de charge et de l'onduleur et le courant de charge DVCC reviennent une fois à leur valeur normale. RESS les relit et réessaie
  toutes les 15 secondes jusqu'à ce qu'ils soient corrects. Ensuite il n'écrit plus rien, et vous pouvez les modifier vous-même sur le Cerbo. Si Dynamic ESS est activé, RESS laisse tout en place.
- **Victron** gère alors lui-même la batterie (autoconsommation jusqu'au *SoC minimum DESS*, ou Dynamic ESS). La recharge intelligente et une session d'apprentissage en cours s'arrêtent, et le minuteur de l'application ne démarre pas. Une voiture déjà en charge avec le minuteur s'arrête à l'heure réglée.
- **Les statistiques** continuent de mesurer. Toutes les pages affichent *RESS est désactivé*, avec l'état réel de Dynamic ESS et les chiffres du jour ; l'application reçoit le même état.
- **Activé** : RESS récupère les prix, replanifie et reprend la commande après environ 20 secondes. Le choix pour Dynamic ESS d'avant la coupure est rétabli.
- L'activation et la coupure se font uniquement dans Node-RED, pas dans le tableau de bord ni dans l'application. Si le fichier est endommagé, RESS reste désactivé par sécurité, avec une notification.
- Pour arrêter Node-RED ou supprimer les flows, coupez d'abord RESS et attendez *losgelaten* (libéré). Un retour au build 68 ou plus ancien réactive RESS, car ces builds ne connaissent pas l'interrupteur.

---

## Dossiers, onglets et importation

### Dossiers

| Dossier | Contenu |
| --- | --- |
| `flows/aangepast/` | Les onglets séparés actuels 0. Toegang, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0 et 9.0. Ici, les groupes gardent leur ancienne place ; `tools/indeling.py` les rapproche dans le fichier d'importation. |
| `handleiding/` | Les textes du guide en cinq langues, la structure et le panneau. `python3 tools/handleiding.py` les place dans l'onglet 5.0 et les vérifie. |
| `demo/` | La démo du tableau de bord dans un seul fichier HTML. Créée avec `node bouw.mjs` dans `tools/demo/` (d'abord une fois `npm install`). |
| [`INSTALL.md`](INSTALL.fr.md) | Instructions pour installer, mettre à jour et supprimer, en cinq langues (`INSTALL.md` est en anglais, puis `.nl`, `.de`, `.fr` et `.es`). Contrôle avec `python3 tools/installatie.py`. |
| `cerbo/` | Le module d'accès pour Node-RED sur le Cerbo (ne pas importer : le tableau de bord l'installe, ou vous le copiez vous-même ; voir [INSTALL.fr.md](INSTALL.fr.md#6-module-daccès-connexion-facultatif)). |
| `flows/RESS-Node_Red-Dashboard_…_buildN_AAAA-MM-JJ_HHMM.json` | Tous les onglets dans un seul fichier d'importation, avec numéro de build, date et heure du build (heure néerlandaise). Créé avec `python3 tools/alle-flows.py`. |
| `docs/readme/` | Les images de ce README. |
| `vendor/` | Code source de `@victronenergy/node-red-contrib-victron` et `victron-vrm-api`, compressé (`.tgz`), seulement pour référence. |

### Onglets

Les noms des onglets dans Node-RED sont en néerlandais.

| Onglet | Rôle |
| --- | --- |
| 0. Toegang | Interrupteur principal RESS et interrupteurs de l'accès (comptes, code PIN, Authenticator, invités), accès de secours |
| 1.0 DESS-RESS Zonnetijden en Verkoopprijs | Basculement DESS/RESS, mode manuel central, heures solaires, planning de vente vers VRM, relecture du DESS Mode |
| 2.0 Prijzen, Blokken & Victron Uitsturing | Prix EnergyZero, calcul des blocs, toutes les 15 s consigne, MinSoC et limites vers le GX, mesure de capacité, mesure de la consommation de nuit (2.7) et de la puissance solaire (2.8), fichier de paramètres |
| 3.0 Dashboard Statistieken | Page Statistiques : récupérer et afficher les statistiques VRM, puissance réseau en direct |
| 4.0 Dashboard 2.0 | Pages Gestion d'énergie, RESS et Paramètres (avec la colonne 5. Accès), session dans le menu latéral |
| 5.0 Dashboard Taal & Vertaling | Choix de la langue NL/EN/DE/FR/ES, la ligne de build dans le menu latéral, la navigation avec les flèches, la première installation, le réglage rapide, les sauvegardes et l'importation |
| 6.0 App-koppeling (MQTT) | Liaison avec l'app RESS via `robosoft/ress/*` |
| 7.0 Dashboard Laadpaal | Page Borne de recharge, recharge intelligente et minuterie (`robosoft/evtimer/*`) |
| 8.0 Dashboard JK-BMS | Page JK-BMS |
| 9.0 Accugezondheid | Page Santé de la batterie : mesure continue et session d'apprentissage |

### Importation

Suivez [INSTALL.fr.md](INSTALL.fr.md) : [première installation](INSTALL.fr.md#2-première-installation), [mettre à jour un tableau de bord existant](INSTALL.fr.md#4-mettre-à-jour-un-tableau-de-bord-ress-existant)
ou [à côté de vos propres flows](INSTALL.fr.md#5-à-côté-de-vos-propres-flows-ou-tableau-de-bord). En bref :

- Importez le plus récent `flows/RESS-Node_Red-Dashboard_…_buildN_….json` en une fois, après avoir supprimé les anciens onglets et nœuds de configuration. Ainsi les nœuds de lien entre les onglets restent intacts.
- Ne choisissez jamais *Import copy* : chaque nœud reçoit alors un autre identifiant.
- Si vous importez quand même des fichiers séparés de `flows/aangepast/`, faites 2.0, 1.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 3.0, 0. Toegang et vérifiez les nœuds de lien "Naar Flow …".

### Liaison app (6.0)

- **Vers l'app (retained, à chaque changement et au moins toutes les 5 minutes) :** `robosoft/ress/status`, `schema`, `analyse`, `meldingen` et `instellingen`.
- **Depuis l'app :** `robosoft/ress/cmd`. Les commandes passent par les mêmes nœuds de lien que les boutons du tableau de bord.
- **Les paramètres depuis l'app** passent par une copie des fonctions de formulaire de 4.0, avec les mêmes vérifications ; le résultat va vers `robosoft/ress/antwoord`.
  Depuis le build 44, `nachtverbruikKw` et `standaardDuur` (mode manuel) sont aussi réglables depuis l'app.
- **Appareils (build 64) :** `robosoft/ress/status` contient `apparaten`, la même liste que sous Mode Actif (`id`, `soort`, `naam`, `stand`, `vermogenW`, `tekst`, `sub`). `laadDoelZonderOntladen` ne figure plus dans les paramètres ; une app plus ancienne qui l'envoie est ignorée. L'affichage dans l'app nécessite une mise à jour de l'app.
- **Build 77 :** `robosoft/ress/status` contient `build`, le numéro du build RESS en marche. `minBlok`, `maxOntlaadKwartieren` et `maxLaadKwartieren` ne figurent plus dans les paramètres ; une app qui les envoie est ignorée. `accugezondheid` contient `omvormers`, le rendement par mois.
- **Planning :** par quart d'heure `kwh` = énergie prévue côté réseau (depuis le build 54), `soc` = SoC cible, `gemeten` (mesuré) et `prognose` (prévision) pour la ligne de batterie.
- **Soleil dans le planning (build 65) :** chaque quart d'heure a aussi `zon` = production solaire prévue en kWh ; `null` s'il n'y a pas de prévision pour ce quart d'heure.
- **Nouveau dans le build 68**, pour les versions de l'application qui l'affichent : `robosoft/ress/laden` (recharge intelligente, avec commandes), `statistieken/history` (chaque jour sur demande), `statistieken/verwachting` (prévision),
  `zonAccu` dans le planning, `accugezondheid` (avec commandes) et `verversen` (avec commandes). Chaque commande reçoit une réponse avec la raison si quelque chose est impossible. Tous les messages sont décrits dans
  [`docs/app-koppeling.md`](docs/app-koppeling.md) (en néerlandais).
- **Nouveau dans le build 69 :** `status` contient l'interrupteur principal, la dernière mesure, l'état réel de Dynamic ESS et la session d'apprentissage ; `schema` contient `voorlopig` (après le dernier prix connu). L'application signale la page ouverte sur `robosoft/ress/app/open` ;
  le rythme suit [6.7 Actualisation](#67-actualisation). `robosoft/ress/verversen` a été supprimé. Si RESS est désactivé ou si une session d'apprentissage est en cours, une commande reçoit la réponse `uit` ou `leersessie`.
- **Nouveau dans le build 73 :** `statistieken/kosten` (montants), les sauvegardes et la carte SD via `installatie/cmd` (créer, liste, restaurer, copier, supprimer, retirer) et `sdKaart` dans `status`. RESS exécute désormais lui-même `robosoft/evtimer/set` ; les topics et les champs sont inchangés.
  Pour `module` et `bewaar` aussi, l'application doit envoyer le nom et le code PIN d'un Administrateur, sauf tant qu'il n'y a pas encore d'Administrateur.
- **Nouveau dans le build 74 :** `prijzen` dans `status` (ce qui manque et pourquoi), `volLaden` dans les paramètres avec la commande `volladen`, `ev` et `laadpaal` dans `statistieken/verwachting`, et le journal via `installatie/cmd` (`logDagen`, `logDag`).
- **Nouveau dans le build 75 :** les commandes `formules` et `herstel`, `formulesVanaf`, `herstel` et les interrupteurs dans les paramètres, `redenen` et `doorladen` pour la borne, `autoLaden` par quart d'heure dans la planification, et le graphique de charge via `statistieken/laden`. Voir [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nouveau dans le build 76 :** `accounts/herstel` (code PIN oublié et première connexion), `vergeten` dans `accounts/lijst`, `instellen` à la connexion, trois nouvelles commandes pour les comptes et `laag` dans la planification de la recharge intelligente. Voir [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nouveau dans le build 78 :** `versie` in `status` (Pre-release 1.0.0), `robosoft/ress/apparaten` (appareils externes, dans l'application pour un Administrateur uniquement), le niveau de batterie et les données de la voiture dans `robosoft/ress/laden` avec quatre commandes, `zonMaxKwh` et `zonnebonusMax`, `planMorgen` dans la prévision et la prévision de stockage dans `sdKaart`. Voir [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nouveau dans le build 80 :** `robosoft/ress/waarschuwingen` (la batterie ne suit pas le planning, avec début et fin) et `robosoft/ress/verloop` (une journée, prévu et réel, sur demande). Voir [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nouveau dans le build 81 :** `wisselVoordeel` dans les paramètres et `laadvermogen` dans `robosoft/ress/status`. Voir [docs/app-koppeling.md](docs/app-koppeling.md).
- **Gestion des comptes (build 53) :** `robosoft/ress/accounts/lijst`, `opdracht`, `antwoord` et `robosoft/ress/toegang/gast`, voir [7.5](#75-comptes-depuis-lapp).
- L'onglet est construit avec `tools/app-koppeling/bouw.py`. Si vous modifiez une fonction de formulaire dans 4.0, exécutez
  `python3 tools/app-koppeling/bouw.py` puis `python3 tools/alle-flows.py`.

### Pas dans ce dépôt

Le jeton VRM, le fichier de paramètres `ess_dashboard_instellingen.json` et le fichier d'accès `ress-toegang.json` du Cerbo (ils contiennent des données sensibles).

## Licence

RESS est disponible sous la [licence MIT](LICENSE). Vous l'utilisez à vos propres risques : RESS pilote vos onduleurs et est fourni sans aucune garantie. Pour les logiciels tiers présents dans ce dépôt, voir [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). RESS n'est pas un produit de Victron Energy.
