// js/snake.js
class Snake {
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.body = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.speed = 150;
        this.score = 0;
        this.growing = false;
    }
    
    update() {
        this.direction = { ...this.nextDirection };
        
        const head = { 
            x: this.body[0].x + this.direction.x, 
            y: this.body[0].y + this.direction.y 
        };
        
        this.body.unshift(head);
    }
    
    move() {
        if (!this.growing) {
            this.body.pop();
        }
        this.growing = false;
    }
    
    checkCollision(wallsEnabled, gridWidth, gridHeight) {
        const head = this.body[0];
        
        // Self collision
        for (let i = 1; i < this.body.length; i++) {
            if (head.x === this.body[i].x && head.y === this.body[i].y) {
                return true;
            }
        }
        
        // Wall collision
        if (wallsEnabled) {
            if (head.x < 0 || head.x >= gridWidth || 
                head.y < 0 || head.y >= gridHeight) {
                return true;
            }
        } else {
            // Wrapping
            if (head.x < 0) head.x = gridWidth - 1;
            if (head.x >= gridWidth) head.x = 0;
            if (head.y < 0) head.y = gridHeight - 1;
            if (head.y >= gridHeight) head.y = 0;
            this.body[0] = head;
        }
        
        return false;
    }
    
    draw(ctx, gridSize) {
        ctx.shadowColor = '#00ffcc';
        ctx.shadowBlur = 10;
        
        this.body.forEach((segment, index) => {
            ctx.fillStyle = index === 0 ? '#00ff88' : '#00cc66';
            ctx.fillRect(
                segment.x * gridSize + 1, 
                segment.y * gridSize + 1, 
                gridSize - 2, 
                gridSize - 2
            );
        });
        
        ctx.shadowBlur = 0;
    }
}