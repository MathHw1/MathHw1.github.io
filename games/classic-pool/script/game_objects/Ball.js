"use strict";

function Ball(initPos,color){
	this.initPos = initPos;
    this.position = initPos.copy();
    this.origin = new Vector2(25,25);
    this.velocity = Vector2.zero;
    this.color = color; 
    this.moving = false;
    this.visible = true;
    this.inHole = false;
}

Object.defineProperty(Ball.prototype, "color",
    {
    	get: function(){
    		if(this.sprite == sprites.redBall){
    			return Color.red;
    		}
    		else if(this.sprite == sprites.yellowBall){
    			return Color.yellow;
    		}
			else if(this.sprite == sprites.blackBall){
    			return Color.black;
    		}
    		else{
    			return Color.white;
    		}
    	},
        set: function (value) {
            if (value === Color.red){
                this.sprite = sprites.redBall;
            }
            else if(value == Color.yellow){
            	this.sprite = sprites.yellowBall;
            }
			else if(value == Color.black){
            	this.sprite = sprites.blackBall;
            }
            else{
            	this.sprite = sprites.ball;
            }
        }
    });

Ball.prototype.shoot = function(power, angle){
    if(power <= 0)
        return;

    this.moving = true;

    this.velocity = calculateBallVelocity(power,angle);
}

var calculateBallVelocity = function(power, angle){

    return new Vector2(100*Math.cos(angle)*power,100*Math.sin(angle)*power);
}

// Share of speed a ball keeps each physics step (table friction) and after hitting a cushion.
const BALL_FRICTION = 0.98;
const CUSHION_BOUNCE = 0.9;

// Called once per physics step, after GameWorld has moved the balls.
Ball.prototype.update = function(delta){

    this.velocity.multiplyWith(BALL_FRICTION);

	if(this.moving && Math.abs(this.velocity.x) < 1 && Math.abs(this.velocity.y) < 1){
        this.stop();
    }
}

// Moves the ball by one sub-step, bouncing off cushions and dropping into pockets.
Ball.prototype.updatePosition = function(delta){

    if(!this.moving || this.inHole)
        return;

    var newPos = this.position.add(this.velocity.multiply(delta));

	if(Game.policy.isInsideHole(newPos)){
        if(Game.sound && SOUND_ON){
            var holeSound = sounds.hole.cloneNode(true);
            holeSound.volume = 0.5;
            holeSound.play();
        }
		this.position = newPos;
        this.inHole = true;
        // Done straight away, not on a timer: timers left over from the computer's
        // practice shots used to fire later and hide balls in the real game.
        this.visible = false;
        this.stop();
        Game.policy.handleBallInHole(this);
		return;
	}

    this.position = newPos;
    this.handleCollision();
}

Ball.prototype.handleCollision = function(){

	var policy = Game.policy;
	var r = this.origin.x;
	var collision = false;

	if(this.position.x - r < policy.leftBorderX){
        this.position.x = policy.leftBorderX + r;
        this.velocity.x = Math.abs(this.velocity.x) * CUSHION_BOUNCE;
        collision = true;
    }
    else if(this.position.x + r > policy.rightBorderX){
        this.position.x = policy.rightBorderX - r;
        this.velocity.x = -Math.abs(this.velocity.x) * CUSHION_BOUNCE;
        collision = true;
    }

    // The long cushions have a gap at the middle pockets. Without it, a ball had to arrive
    // within about 10px of dead centre to drop, so the middle pockets almost never took a ball.
    if(Math.abs(this.position.x - policy.topCenterHolePos.x) < MIDDLE_POCKET_MOUTH)
        return collision;

    if(this.position.y - r < policy.topBorderY){
        this.position.y = policy.topBorderY + r;
        this.velocity.y = Math.abs(this.velocity.y) * CUSHION_BOUNCE;
        collision = true;
    }
    else if(this.position.y + r > policy.bottomBorderY){
        this.position.y = policy.bottomBorderY - r;
        this.velocity.y = -Math.abs(this.velocity.y) * CUSHION_BOUNCE;
        collision = true;
    }

    return collision;
}

Ball.prototype.stop = function(){

    this.moving = false;
    this.velocity = Vector2.zero;
}

Ball.prototype.reset = function(){
	this.inHole = false;
	this.moving = false;
	this.velocity = Vector2.zero;
	this.position = this.initPos.copy();   // a copy, so cushion bounces can't move the rack spot
	this.visible = true;
}

Ball.prototype.out = function(){

	this.position = new Vector2(0, 900);
	this.visible = false;
	this.inHole = true;

}

Ball.prototype.draw = function () {
    if(!this.visible)
        return;

	drawPoolBall(this.number, this.position);
};

// Real 8-ball colours: 1 yellow, 2 blue, 3 red, 4 purple, 5 orange, 6 green, 7 maroon, 8 black.
// 9-15 are the same colours as stripes on white, and the cue ball is plain white.
var BALL_COLOURS = ['#f8f6ee', '#f4c20d', '#1d4ed8', '#d62828', '#5b2a86', '#f07a1a', '#15803d', '#7f1d2d', '#111111'];

function drawPoolBall(number, position){
    var ctx = Canvas2D._canvasContext, scale = Canvas2D.scale, r = BALL_SIZE / 2;
    var colour = BALL_COLOURS[number > 8 ? number - 8 : number] || BALL_COLOURS[0];
    ctx.save();
    ctx.scale(scale.x, scale.y);
    ctx.translate(position.x, position.y);

    ctx.beginPath();
    ctx.arc(2, 3, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    if(number > 8){
        ctx.fillStyle = BALL_COLOURS[0];
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = colour;
        ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
    }
    else {
        ctx.fillStyle = colour;
        ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    // Light from the top left and shade underneath, so it looks round.
    var shine = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
    shine.addColorStop(0, 'rgba(255,255,255,0.6)');
    shine.addColorStop(0.35, 'rgba(255,255,255,0)');
    shine.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = shine;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    if(number > 0){
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.fillStyle = '#111111';
        ctx.font = 'bold ' + Math.round(r * 0.58) + 'px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(number), 0, r * 0.04);
    }
    ctx.restore();
}
