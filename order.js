export function orderPage(services){
  const choices=Object.entries(services).map(([id,service])=>
    `<label class="choice"><input type="checkbox" name="service" value="${id}">${service.title}</label>`
  ).join('')
  return `<div class="order-layout">
    <div><h1>Order</h1></div>
    <form autocomplete="off" novalidate>
      <fieldset class="identity">
        <legend>Your details</legend>
        <label>Name <small>(required)</small><input name="name" placeholder="Your name" required autocomplete="off"></label>
        <label>Company / activity <small>(optional)</small><input name="company" placeholder="Company or field of work"></label>
      </fieldset>
      <fieldset class="contacts">
        <legend>Contact <small>At least one contact method is required</small></legend>
        <label>Phone / Telegram<input type="text" name="contact" placeholder="Phone number or @username"></label>
        <label>Email<input type="email" name="email" placeholder="you@example.com"></label>
      </fieldset>
      <fieldset class="choices"><legend>Services <small>Choose one or more</small></legend>${choices}</fieldset>
      <label class="wide"><strong>Request or wishes</strong> <small>Optional</small><textarea name="request" rows="3" placeholder="What would you like us to create? Include any timing or preferences."></textarea></label>
      <div class="consent wide">
        <input id="consent" type="checkbox" name="consent" required>
        <div><label for="consent">I agree to the </label><button type="button" data-policy>Privacy policy</button>
        and <button type="button" data-policy>Personal data processing policy</button> (required)</div>
      </div>
      <div class="send wide"><button class="cta" disabled type="submit">Submit</button>
      <small role="status">Local demo. No data will be sent.</small></div>
    </form>
  </div>`
}
export function attachOrder(form){
  const fields=form.elements
  const feedback=form.querySelector('[role=status]')
  const submit=form.querySelector('[type=submit]')
  function validate(){
    const email=fields.email
    const contact=fields.contact.value.trim()
    const validEmail=email.value&&email.validity.valid
    const service=form.querySelector('[name=service]:checked')
    submit.disabled=!(fields.namedItem('name').value.trim()&&(contact||validEmail)&&
      email.validity.valid&&service&&fields.consent.checked)
    feedback.textContent=!email.validity.valid?'Check the email address.':
      submit.disabled?'Local demo. No data will be sent.':'Ready for preview. Nothing will be sent.'
  }
  form.addEventListener('input',validate)
  form.addEventListener('submit',event=>{
    event.preventDefault()
    validate()
    if(!submit.disabled)feedback.textContent='Demo complete. No data was sent.'
  })
  validate()
}

