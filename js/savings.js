const form = document.querySelector(".savings-form");
const result = document.querySelector(".savings-result");
function calculate() {
  if (!form.checkValidity()) {
    result.textContent = "Enter a non-negative number in each field and a whole number of monthly tasks.";
    return;
  }
  const values = form.elements;
  const hours = values.volume.valueAsNumber * values.minutes.valueAsNumber / 60;
  const net = hours * values.rate.valueAsNumber - values.software.valueAsNumber;
  const money = new Intl.NumberFormat("en-IN", {style:"currency",currency:values.currency.value,maximumFractionDigits:2});
  const number = new Intl.NumberFormat("en-IN", {maximumFractionDigits:2});
  if (![hours,net].every(Number.isFinite)) { result.textContent = "Enter smaller values to calculate the estimate."; return; }
  const months = values.setup.valueAsNumber / net;
  const payback = net <= 0 ? "No payback at this monthly value" : number.format(months) + " months";
  result.textContent = number.format(hours) + " hours per month · " + money.format(net) + " net monthly value · " + payback;
}
form.addEventListener("input", calculate);
calculate();
