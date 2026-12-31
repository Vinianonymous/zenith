export class Stopwatch {
    secondsElapsed = 0;
    isCounting = false;
    cyclePeriod = 15;
    cycleEnabled = false;
    tickingEnabled = false;
    id = 0;
    audio = new Audio("media/tick.mp3?v=2");
    cycleEvent = new CustomEvent("cycle", {
        detail: {},
        composed: true,
        bubbles: true,
    }); // This basically exposes the function
    render(label) {
        const hour = String(Math.floor(this.secondsElapsed / 3600)).padStart(2, "0");
        const minute = String(Math.floor((this.secondsElapsed % 3600) / 60)).padStart(2, "0");
        const second = String(this.secondsElapsed % 60).padStart(2, "0");
        label.textContent = `${hour}:${minute}:${second}`;
    }
    toggle(label) {
        if (!this.isCounting) {
            this.isCounting = true;
            this.id = setInterval(() => {
                this.secondsElapsed++;
                this.render(label);
                // TODO: Play sound
                if (this.tickingEnabled) {
                    this.audio.currentTime = 0;
                    this.audio.play();
                }
                if (this.secondsElapsed % (this.cyclePeriod * 60) == 0 && this.cycleEnabled) {
                    document.dispatchEvent(this.cycleEvent);
                }
            }, 1000);
        }
        else {
            this.isCounting = false;
            clearInterval(this.id);
        }
        if (label && label.classList) {
            label.classList.toggle("running", this.isCounting);
        }
    }
}
export class Timer {
    // Default 5 min timer
    secondsRemaining = 300;
    id = 0;
    isCounting = false;
    render(label) {
        const hour = String(Math.floor(this.secondsRemaining / 3600)).padStart(2, "0");
        const minute = String(Math.floor((this.secondsRemaining % 3600) / 60)).padStart(2, "0");
        const second = String(this.secondsRemaining % 60).padStart(2, "0");
        label.textContent = `${hour}:${minute}:${second}`;
    }
    toggleCounting(label) {
        this.render(label);
        if (!this.isCounting) {
            this.isCounting = true;
            this.id = setInterval(() => {
                this.secondsRemaining--;
                this.render(label);
                if (this.secondsRemaining <= 0) {
                    this.isCounting = false;
                    label.textContent = "IC completed!";
                    clearInterval(this.id);
                }
            }, 1000);
        }
        else {
            this.isCounting = false;
            clearInterval(this.id);
        }
        if (label && label.classList) {
            label.classList.toggle("running", this.isCounting);
        }
    }
}
