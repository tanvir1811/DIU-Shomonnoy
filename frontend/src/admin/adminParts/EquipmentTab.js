import React from "react";

export function EquipmentTab({ equipmentList, onDelete }) {
  return (
    <div className="grid">
      {equipmentList.length === 0 && <p className="message-empty">No equipment listings to review.</p>}
      {equipmentList.map(function (item) {
        return (
          <div className="card equipment-card" key={item.Equipment_id}>
            {item.Picture_url !== "" ? (
              <img className="equipment-image" src={item.Picture_url} alt={item.Title} />
            ) : (
              <div className="equipment-image equipment-no-image">No picture</div>
            )}
            <h3>{item.Title}</h3>
            <span className="tag">{item.Asking_Type}</span> <span className="tag">{item.Equipment_Condition}</span>
            <p><strong>{item.Asking_Type === "Lend" || item.Price === null ? "Free" : "৳ " + item.Price}</strong></p>
            <button className="btn btn-danger" onClick={function () { onDelete(item.Equipment_id); }}>Remove equipment</button>
          </div>
        );
      })}
    </div>
  );
}