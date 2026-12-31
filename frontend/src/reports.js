import { getLogs } from "./api.js";
const reports_holder = document.getElementById('reports');
async function loadICLogs() {
    try {
        return await getLogs();
    }
    catch (error) {
        console.error("Could not get IC logs");
    }
}
let logs;
logs = await loadICLogs() || [];
function renderIC() {
    logs.forEach((log) => {
        const element = document.createElement('p');
        element.textContent = `${log.report} at ${log.timestamp}`;
        element.className = '.report';
        reports_holder.appendChild(element);
    });
}
renderIC();
