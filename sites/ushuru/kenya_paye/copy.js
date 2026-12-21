// Copy buttons on the kenya_paye guide. Each button names the element whose text it
// copies in data-copy. Without a clipboard, it selects the text so the visitor can copy it.
class CopyButtons {
  static start(doc) {
    for (const button of doc.querySelectorAll("button[data-copy]")) {
      button.addEventListener("click", () => CopyButtons.copy(doc, button));
    }
  }

  static async copy(doc, button) {
    const source = doc.getElementById(button.dataset.copy);
    if (!source) {
      return;
    }
    try {
      await navigator.clipboard.writeText(source.textContent);
      CopyButtons.flash(button, "Copied");
    } catch {
      const range = doc.createRange();
      range.selectNodeContents(source);
      const selection = doc.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      CopyButtons.flash(button, "Selected");
    }
  }

  static flash(button, text) {
    button.textContent = text;
    button.classList.add("done");
    setTimeout(() => {
      button.textContent = "Copy";
      button.classList.remove("done");
    }, 1600);
  }
}

CopyButtons.start(document);
