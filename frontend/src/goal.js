"use strict";
class Goal extends HTMLElement {
    shadow;
    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: "open" });
    }
    connectedCallback() {
        // Read attributes from element builder
        const name = this.getAttribute("goalName") || "Unnamed goal!";
        // Build HTML
        this.shadow.innerHTML = `
      <div id = "goal-card" >
        <div id="name" > Name: </div>
      </div>
    `;
        // Get HTML constants
        const nameL = this.shadow.getElementById('name');
        // Render HTML
        nameL.textContent = name;
        // Goal Actions definitions
    }
}
customElements.define("goal-element", Goal);
