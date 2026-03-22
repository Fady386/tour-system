import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";

export default function App() {
  const [data, setData] = useState([]);

  // 🔒 Load saved data
  useEffect(() => {
    const saved = localStorage.getItem("tourData");
    if (saved) setData(JSON.parse(saved));
  }, []);

  // 💾 Save automatically
  useEffect(() => {
    localStorage.setItem("tourData", JSON.stringify(data));
  }, [data]);

  const handleFile = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();

    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target.result, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(ws);

      const newData = json
        .filter((row) => row.TC === "Fady Farid")
        .map((row) => ({
          id: row["Booking Ref"] + row.Date + row["Pick Up Time"],
          date: formatDate(row.Date),
          rawDate: new Date(row.Date),
          day: getDay(row.Date),
          name: row["Booking Name"],
          service: simplify(row.Service),
          pax: row.Adults,
          time: row["Pick Up Time"] || "--",
          details: row["From-To"],
          notes: row.Notes,
          driver: "",
          meeting: "",
          hotel: extractHotel(row["From-To"]),
        }));

      // 🔄 Merge with existing data (no duplicates)
      const merged = [...data, ...newData];
      const unique = Array.from(new Map(merged.map(i => [i.id, i])).values())
        .sort((a, b) => a.rawDate - b.rawDate);

      setData(unique);
    };

    reader.readAsBinaryString(file);
  };

  const simplify = (text) => {
    if (!text) return "";
    if (text.toLowerCase().includes("arrival")) return "Arrival";
    if (text.toLowerCase().includes("departure")) return "Departure";
    if (text.toLowerCase().includes("transfer")) return "Transfer";
    if (text.toLowerCase().includes("tour")) return "Tour";
    return text;
  };

  const extractHotel = (text) => {
    if (!text) return "";
    if (text.includes("FS")) return "Four Seasons";
    if (text.includes("SBIV")) return "Steigenberger";
    return "";
  };

  const formatDate = (date) => {
    const d = new Date(date);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  const getDay = (date) => {
    return new Date(date).toLocaleDateString("en-US", { weekday: "long" });
  };

  const updateField = (index, field, value) => {
    const newData = [...data];
    newData[index][field] = value;
    setData(newData);
  };

  // 📅 Group by day
  const grouped = data.reduce((acc, item) => {
    const key = item.date + " - " + item.day;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#0f2a1d] text-white p-4">
      {/* 🔰 Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Abercrombie_%26_Kent_logo.png"
            alt="A&K"
            className="h-10"
          />
          <div>
            <div className="text-lg font-bold">Fady Tour Director</div>
            <div className="text-sm text-gray-300">Daily Operations</div>
          </div>
        </div>

        {/* Upload Button */}
        <label className="bg-[#c8a96a] text-black px-4 py-2 rounded-xl cursor-pointer font-semibold">
          Upload Excel
          <input type="file" onChange={handleFile} hidden />
        </label>
      </div>

      {/* 📅 Timeline */}
      {Object.keys(grouped).length === 0 && (
        <div className="text-center text-gray-300 mt-20">
          Upload Excel file to show schedule
        </div>
      )}

      {Object.keys(grouped).map((day, dIndex) => (
        <div key={dIndex} className="mb-8">
          {/* Day Header */}
          <div className="text-xl font-bold border-b border-gray-500 pb-2 mb-4">
            {day}
          </div>

          {grouped[day].map((item, i) => (
            <div key={i} className="mb-4 p-4 bg-[#163826] rounded-xl border-l-4 border-[#c8a96a]">
              <div className="font-bold text-lg">{item.name}</div>

              <div className="text-gray-200">
                {item.service} | {item.pax} pax
              </div>

              <div className="text-gray-300">
                ⏰ {item.time} | Meeting: {item.meeting || "--"}
              </div>

              <div className="mt-2">
                🚗 Driver:
                <input
                  value={item.driver}
                  onChange={(e) => updateField(i, "driver", e.target.value)}
                  className="ml-2 p-1 text-black rounded"
                />
              </div>

              <div className="mt-2">
                🕒 Meeting Time:
                <input
                  value={item.meeting}
                  onChange={(e) => updateField(i, "meeting", e.target.value)}
                  className="ml-2 p-1 text-black rounded"
                />
              </div>

              <div className="mt-2">🏨 {item.hotel}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
