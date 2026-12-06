(() => {
  "use strict";

  document.body.classList.add("is-ready");
  const activePage = document.body.dataset.page;
  const pageLinks = document.querySelectorAll(".site-nav nav a");
  pageLinks.forEach((link) => {
    const destination = link.getAttribute("href").replace(".html", "");
    if (destination === activePage) link.setAttribute("aria-current", "page");
  });

  const cartCount = document.querySelector("[data-cart-count]");
  const cartStatus = document.querySelector("[data-cart-status]");
  let totalItems = 0;

  document.querySelectorAll("[data-add-to-bag]").forEach((button) => {
    button.addEventListener("click", () => {
      totalItems += 1;
      cartCount.textContent = String(totalItems);
      cartCount.hidden = false;
      cartStatus.textContent = `${button.dataset.productName} added to your bag. ${totalItems} ${totalItems === 1 ? "item" : "items"} in your bag.`;
    });
  });

  const finder = document.querySelector("[data-store-finder]");
  if (finder) {
    const input = finder.querySelector("input");
    const cards = [...document.querySelectorAll("[data-store-city]")];
    const status = document.querySelector("[data-store-status]");

    function filterStores() {
      const query = input.value.trim().toLocaleLowerCase();
      let matches = 0;
      cards.forEach((card) => {
        const visible = card.dataset.storeCity.toLocaleLowerCase().includes(query);
        card.hidden = !visible;
        if (visible) matches += 1;
      });
      status.textContent = matches
        ? `${matches} sample ${matches === 1 ? "location" : "locations"} shown.`
        : "No sample locations match that search. Try another city.";
    }

    finder.addEventListener("submit", (event) => {
      event.preventDefault();
      filterStores();
    });
    input.addEventListener("input", filterStores);
  }
})();
