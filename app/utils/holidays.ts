import type { Holiday } from "~/shared/types/calendar";

export const russianHolidays: Holiday[] = [
  // Официальные праздники
  { id: "new-year", name: "Новый год", date: "2024-01-01", type: "official" },
  {
    id: "new-year-2",
    name: "Новогодние каникулы",
    date: "2024-01-02",
    type: "official",
  },
  {
    id: "new-year-3",
    name: "Новогодние каникулы",
    date: "2024-01-03",
    type: "official",
  },
  {
    id: "new-year-4",
    name: "Новогодние каникулы",
    date: "2024-01-04",
    type: "official",
  },
  {
    id: "new-year-5",
    name: "Новогодние каникулы",
    date: "2024-01-05",
    type: "official",
  },
  {
    id: "new-year-6",
    name: "Новогодние каникулы",
    date: "2024-01-06",
    type: "official",
  },
  {
    id: "new-year-7",
    name: "Новогодние каникулы",
    date: "2024-01-07",
    type: "official",
  },
  {
    id: "new-year-8",
    name: "Новогодние каникулы",
    date: "2024-01-08",
    type: "official",
  },
  {
    id: "defender-day",
    name: "День защитника Отечества",
    date: "2024-02-23",
    type: "official",
  },
  {
    id: "womens-day",
    name: "Международный женский день",
    date: "2024-03-08",
    type: "official",
  },
  {
    id: "labour-day",
    name: "Праздник Весны и Труда",
    date: "2024-05-01",
    type: "official",
  },
  {
    id: "victory-day",
    name: "День Победы",
    date: "2024-05-09",
    type: "official",
  },
  {
    id: "russia-day",
    name: "День России",
    date: "2024-06-12",
    type: "official",
  },
  {
    id: "unity-day",
    name: "День народного единства",
    date: "2024-11-04",
    type: "official",
  },

  // Религиозные праздники
  {
    id: "orthodox-christmas",
    name: "Рождество Христово",
    date: "2024-01-07",
    type: "religious",
  },
  { id: "easter", name: "Пасха", date: "2024-05-05", type: "religious" },

  // Культурные праздники
  {
    id: "valentines",
    name: "День святого Валентина",
    date: "2024-02-14",
    type: "cultural",
  },
  { id: "halloween", name: "Хэллоуин", date: "2024-10-31", type: "cultural" },
];

// Функция для получения праздников за год
export function getHolidaysForYear(year: number): Holiday[] {
  return russianHolidays.map((holiday) => {
    const date = new Date(holiday.date);
    date.setFullYear(year);
    return {
      ...holiday,
      date: date.toISOString().split("T")[0],
      id: `${holiday.id}-${year}`,
    };
  });
}

// Функция для получения праздников на конкретную дату
export function getHolidaysForDate(date: Date): Holiday[] {
  const year = date.getFullYear();
  const holidays = getHolidaysForYear(year);

  return holidays.filter((holiday) => {
    const holidayDate = new Date(holiday.date);
    return (
      holidayDate.getDate() === date.getDate() &&
      holidayDate.getMonth() === date.getMonth() &&
      holidayDate.getFullYear() === date.getFullYear()
    );
  });
}
