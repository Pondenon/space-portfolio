- **Source & Date :** [À COMPLÉTER : Plateforme / Canal · Date]
- **Identité :** [À COMPLÉTER : Nom ou Anonyme · Organisation / Secteur · Pays]

---

### Comment as-tu décroché le stage ?
J’aimais les cours de C et d’Unix un peu plus que ce qui est probablement sain. Puis j’ai fait un projet MPI qui s’est bloqué en deadlock pendant une semaine. J’ai parlé de ce deadlock pendant la majorité de mon entretien.

### Quelle part de ta semaine est vraiment de la performance ?
Peut-être 30 % ? 30 % de débogage, 25 % de systèmes de build, scripts de jobs et infrastructure, et le reste à aider les utilisateurs et lire la doc. Personne ne m’avait prévenu pour CMake.

### Le travail CPU est-il mort maintenant que tout le monde veut des GPU ?
Non, non. Il y a beaucoup d’énergie autour du portage GPU, et tu passes un temps fou à éviter les allers-retours de données. Mais énormément de code tourne encore sur CPU et quelqu’un doit s’en occuper.

### Que construire pour paraître prêt ?
Prends un seul truc, disons un produit matriciel. Fais-le en séquentiel, OpenMP et CUDA. Profile les trois et explique ce que tu observes, y compris quand le GPU perd. Il perdra sur les petites tailles ! Et mets-le quelque part où je peux vraiment le lancer.

### Doctorat, master, diplôme d’ingénieur ?
Pour mon type de poste, un diplôme d’ingénieur et la preuve que tu sais déboguer comptent déjà énormément. Je n’ai jamais senti que j’avais besoin d’un doctorat.

### Comment demander de l’aide sans avoir l’air perdu ?
Tu vas avoir l’air un peu perdu, c’est normal. Ne viens juste pas avec « ça ne marche pas ». Apporte l’erreur exacte, ce que tu as essayé et le plus petit exemple qui casse. Et n’attends pas trois jours.

### Partie préférée et moins préférée ?
Préférée : tu changes ta façon de parcourir la mémoire et d’un coup c’est beaucoup plus rapide. Ça ressemble à de la magie, sauf que tu peux l’expliquer. Moins préférée : mauvaise version de compilateur. Ta journée est fichue.

### Utilises-tu l’IA ?
Pour des scripts et des premiers jets, bien sûr. Mais si elle dit que quelque chose est plus rapide, je mesure. Côté conseil : apprends Linux, le fonctionnement de la mémoire et l’usage d’un profileur avant de courir après les frameworks à la mode.

> **Enseignement clé :** Maîtriser Linux, la mémoire, le débogage et le profilage avant les frameworks — et toujours mesurer soi-même chaque gain annoncé, y compris par une IA.
