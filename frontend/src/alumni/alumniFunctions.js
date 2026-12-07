export const FIRST_GRADUATION_YEAR = 2005; // keep the same as the backend

// ["2026", "2025", ... "2005"] newest first (only years that already started)
export function getGraduationYearList() {
  const years = [];
  for (let year = new Date().getFullYear(); year >= FIRST_GRADUATION_YEAR; year--) {
    years.push(String(year));
  }
  return years;
}

// Check that the alumni form has all required values
export function isAlumniFormValid(alumniForm) {
  const year = Number(alumniForm.Graduation_Year);
  return (
    alumniForm.Contact_Email.includes("@") &&
    alumniForm.Contact_Email.includes(".") &&
    alumniForm.Batch.trim() !== "" &&
    alumniForm.Department !== "" &&
    Number.isInteger(year) &&
    year >= FIRST_GRADUATION_YEAR &&
    year <= new Date().getFullYear()
  );
}

// Keep only the cards that match the search text, department and graduation year (empty = any)
export function filterAlumni(cardList, searchText, selectedDepartment, selectedYear) {
  const lowerSearchText = searchText.toLowerCase();
  return cardList.filter(function (card) {
    const textMatches =
      String(card.Name || "").toLowerCase().includes(lowerSearchText) ||
      String(card.Batch || "").toLowerCase().includes(lowerSearchText) ||
      String(card.Department || "").toLowerCase().includes(lowerSearchText);
    const departmentMatches = selectedDepartment === "" || card.Department === selectedDepartment;
    const yearMatches = selectedYear === "" || String(card.Graduation_Year) === String(selectedYear);
    return textMatches && departmentMatches && yearMatches;
  });
}

// Department list plus the saved value if it is not in the list (so an older value is not shown blank)
export function getDepartmentOptions(departmentList, currentValue) {
  if (currentValue && !departmentList.includes(currentValue)) {
    return [currentValue, ...departmentList];
  }
  return departmentList;
}