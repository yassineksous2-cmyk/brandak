# Carte de visite interactive — Brandak

Une carte de profil inspirée du pack Brandak et du challenge **« Des designs pro dans votre appli, sans designer »** de la Nuit de l’Info. La carte reprend l’identité bleu nuit et or du pack, puis la transforme en objet interactif : inclinaison 3D, reflet mobile, retournement et révélation lumineuse de la lune.

## Fonctionnalités

- Recto avec portrait, nom, rôle et présentation ; verso avec coordonnées, réseaux sociaux et QR.
- Inclinaison 3D à la souris, avec reflet et sceau lunaire réactifs.
- Retournement au clic, au toucher, avec Entrée ou Espace. Les liens du verso restent indépendants du retournement.
- Réglages en direct pour le profil, le portrait, les coordonnées, les réseaux sociaux, l’URL du QR et les couleurs.
- Sauvegarde locale des réglages dans le navigateur, avec action de réinitialisation.
- Mise en page responsive, focus visible et prise en compte de `prefers-reduced-motion`.

## Démarrer

Aucun framework, dépendance ou build n’est nécessaire. Ouvrez `index.html` dans un navigateur pour consulter la carte. Pour que le QR dynamique encode une URL publique, servez le dossier depuis une adresse HTTP(S) ou saisissez l’URL publique dans Réglages.

## Personnaliser la carte

### Depuis l’application

Ouvrez Réglages pour modifier le profil, choisir un portrait, saisir les coordonnées, ajouter les liens sociaux et ajuster les couleurs. Une photo importée doit peser au maximum 1,5 Mo. Les changements restent dans le stockage local de ce navigateur et de cette origine ; ils ne modifient pas les fichiers du projet.

### Pour modifier les valeurs par défaut

Dans `script.js`, modifiez l’objet `CARD_CONFIG` situé au début du fichier. Il contient le nom, le rôle, la présentation, le portrait, l’e-mail, le téléphone, les réseaux, les ressources et la palette par défaut. Dans `style.css`, les variables `--brand`, `--brand-deep` et `--brand-2` définissent les couleurs principales.

Les valeurs actuelles **John Doe**, **Étudiant** et le portrait sont des exemples issus du visuel de profil fourni. Remplacez-les avant la remise.

## Ressources du pack

| Fichier | Usage |
| --- | --- |
| `assets/brandak-card-profile.png` | Référence de composition du recto |
| `assets/profile-demo.png` | Portrait de démonstration recadré depuis le visuel de profil |
| `assets/brandak-icon-sheet.png` | Planche d’icônes ; le pictogramme fusée apparaît sur le recto |
| `assets/brandak-qr.png` | QR fourni, affiché au verso |
| `assets/og-image.png` | Aperçu Open Graph fourni |
| `assets/brandak-onboarding-*-reference.png` | Références non affichées ; l’interface reste centrée sur la carte |

Le QR du pack n’a pas été vérifié comme pointant vers l’URL finale. Renseignez l’URL publiée dans Réglages pour générer un QR dynamique. Ce mode envoie l’adresse publique au service QR Server. L’aperçu Open Graph fourni contient le profil de démonstration et des statistiques d’exemple : remplacez-le par un export personnalisé avant le partage.

## Déploiement

Le site est déployé sur **Render** comme service web Docker : [brandak.onrender.com](https://brandak.onrender.com). Render construit l’image depuis le `Dockerfile` à la racine et sert le site avec Nginx sur le port `10000`.

Pour lancer le conteneur localement :

```sh
docker build -t brandak .
docker run --rm -p 10000:10000 brandak
```

Ouvrez ensuite `http://localhost:10000`. Les nouveaux commits poussés sur `main` sont déployés automatiquement. L’instance gratuite se met en veille après une période d’inactivité ; la première requête suivante peut prendre environ 50 secondes de plus.

## Avant la remise

- [ ] Remplacer le profil et le portrait de démonstration.
- [ ] Vérifier la destination du QR et personnaliser l’aperçu Open Graph.
- [ ] Confirmer que les ressources citées correspondent aux fichiers Brandak réellement utilisés.
- [ ] Tester clic, Entrée/Espace, liens, tactile, focus et réduction des animations sur la version publiée.
- [ ] Prendre les captures d’écran uniquement depuis l’application en ligne.
- [ ] Ne communiquer les e-mails des membres de l’équipe qu’avec leur accord.
