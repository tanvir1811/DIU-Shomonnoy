// Starting (empty) values for the SGPA form
export function getEmptySgpaForm() {
  return { Semester: "", Year: "", SGPA: "", Credits: "" };
}

// Return an error message for the SGPA form, or "" if everything is fine
export function getSgpaErrorMessage(form) {
  if (form.Semester === "" || form.Year === "") {
    return "Please choose a semester and a year.";
  }
  const sgpa = Number(form.SGPA);
  if (form.SGPA === "" || isNaN(sgpa) || sgpa < 0 || sgpa > 4) {
    return "SGPA must be a number between 0.00 and 4.00.";
  }
  if (form.Credits !== "") {
    const credits = Number(form.Credits);
    if (isNaN(credits) || credits <= 0 || credits > 30) {
      return "Credits must be a number between 0 and 30 (or leave it empty).";
    }
  }
  return "";
}

// "3.456" -> "3.46"; null -> "-"
export function formatGpa(value) {
  return value === null || value === undefined ? "-" : Number(value).toFixed(2);
}

// One line that explains how the CGPA was calculated
export function getMethodText(method) {
  if (method === "weighted") return "Calculated using credits: (sum of SGPA x credits) / total credits.";
  if (method === "simple") return "Simple average of your SGPAs. Add credits to every semester to get a credit-weighted CGPA.";
  return "Add your first semester to see your CGPA.";
}