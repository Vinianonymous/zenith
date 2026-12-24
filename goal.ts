class Goal extends HTMLElement {
  private shadow: ShadowRoot;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    // Read attributes from element builder
    const name = (this.getAttribute("goalName") as string) || "Unnamed goal!";
    // Build HTML
    this.shadow.innerHTML = `
      <div id = "goal-card" >
        <div id="name" > Name: </div>
      </div>
    `
    // Get HTML constants
    const nameL = this.shadow.getElementById('name') as HTMLDivElement;


    // Render HTML
    nameL.textContent = name;

    // Goal Actions definitions
  }
}

customElements.define("goal", Goal);
