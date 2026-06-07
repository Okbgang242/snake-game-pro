// js/storage.js
const Storage = {
    // Récupère la liste des 5 meilleurs scores
    getHighScores() {
        const scores = localStorage.getItem('snakeHighScoresList');
        return scores ? JSON.parse(scores) : [];
    },
    
    // Sauvegarde un nouveau score s'il fait partie du Top 5
    saveHighScore(name, score) {
        // Nettoyage du nom si vide
        const player = name.trim() || "ANONYME";
        let scores = this.getHighScores();
        
        // Ajouter le nouveau score
        scores.push({ name: player, score: parseInt(score) || 0 });
        
        // Trier du plus grand au plus petit
        scores.sort((a, b) => b.score - a.score);
        
        // Ne garder que les 5 meilleurs
        scores = scores.slice(0, 5);
        
        // Sauvegarder dans le navigateur
        localStorage.setItem('snakeHighScoresList', JSON.stringify(scores));
    },

    // Garde la compatibilité pour afficher le record absolu sur l'écran de jeu
    getHighScore() {
        const scores = this.getHighScores();
        return scores.length > 0 ? scores[0].score : 0;
    }
};
