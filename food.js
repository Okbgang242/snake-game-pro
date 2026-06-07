class Food {
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.position = { x: 0, y: 0 };
        this.type = 'red';
        this.goldTimer = null;
    }
    
    generate(snakeBody, canvasWidth, canvasHeight) {
        let newPos;
        do {
            newPos = {
                x: Math.floor(Math.random() * (canvasWidth / this.gridSize)),
                y: Math.floor(Math.random() * (canvasHeight / this.gridSize))
            };
        } while (snakeBody.some(segment => segment.x === newPos.x && segment.y === newPos.y));
        
        this.position = newPos;
        
        // 20% chance golden apple
        if (Math.random() < 0.2) {
            this.type = 'gold';
            this.startGoldTimer();
        } else {
            this.type = 'red';
            if (this.goldTimer) clearTimeout(this.goldTimer);
        }
    }
    
    startGoldTimer() {
        if (this.goldTimer) clearTimeout(this.goldTimer);
        this.goldTimer = setTimeout(() => {
            if (this.type === 'gold') {
                this.type = 'red';
            }
        }, 5000);
    }
    
    draw(ctx, gridSize) {
        ctx.fillStyle = this.type === 'gold' ? '#ffd700' : '#ff0000';
        ctx.shadowColor = this.type === 'gold' ? '#ffd700' : '#ff0000';
        ctx.shadowBlur = 15;
        
        ctx.fillRect(
            this.position.x * gridSize + 2, 
            this.position.y * gridSize + 2, 
            gridSize - 4, 
            gridSize - 4
        );
        
        ctx.shadowBlur = 0;
    }
}