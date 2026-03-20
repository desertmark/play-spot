const { v4: uuidv4 } = require('uuid');
const { faker } = require('@faker-js/faker');
const fs = require('fs');

// Default entity ranges
const ENTITY_RANGES = {
  establishments: { min: 5, max: 10 },
  bookableUnits: { min: 10, max: 20 },
  timeSlots: { min: 20, max: 30 },
  reservations: { min: 10, max: 15 },
  reservationSlots: { min: 30, max: 50 },
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate Establishments
function generateEstablishments(count) {
  return Array.from({ length: count }, () => ({
    id: uuidv4(),
    ownerId: uuidv4(),
    name: faker.company.name(),
    description: faker.company.catchPhrase(),
    address: faker.location.streetAddress(),
    city: faker.location.city(),
    country: faker.location.country(),
    state: faker.location.state(),
    zipCode: faker.location.zipCode(),
    longitude: faker.location.longitude(),
    latitude: faker.location.latitude(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

// Generate Bookable Units
function generateBookableUnits(count, establishments) {
  const sportTypes = ['padel', 'football', 'tennis', 'basketball', 'other'];
  return Array.from({ length: count }, () => {
    const est = establishments[randomInt(0, establishments.length - 1)];
    return {
      id: uuidv4(),
      establishmentId: est.id,
      name: faker.commerce.productName(),
      sportType: sportTypes[randomInt(0, sportTypes.length - 1)],
      description: faker.lorem.sentence(),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  });
}

// Generate Time Slots
function generateTimeSlots(count, bookableUnits) {
  return Array.from({ length: count }, () => {
    const unit = bookableUnits[randomInt(0, bookableUnits.length - 1)];
    return {
      id: uuidv4(),
      bookableUnitId: unit.id,
      dayOfWeek: randomInt(0, 6),
      startTime: '09:00',
      endTime: '10:00',
      isActive: true,
    };
  });
}

// Generate Reservations
function generateReservations(count) {
  return Array.from({ length: count }, () => ({
    id: uuidv4(),
    userId: uuidv4(),
    status: 'confirmed',
    notes: faker.lorem.sentence(),
    createdAt: new Date().toISOString(),
  }));
}

// Generate Reservation Slots
function generateReservationSlots(count, reservations, timeSlots) {
  return Array.from({ length: count }, () => {
    const reservation = reservations[randomInt(0, reservations.length - 1)];
    const timeSlot = timeSlots[randomInt(0, timeSlots.length - 1)];
    return {
      id: uuidv4(),
      reservationId: reservation.id,
      timeSlotId: timeSlot.id,
      date: faker.date.future().toISOString().split('T')[0],
    };
  });
}

// Main seeding logic
function main() {
  const estCount = randomInt(ENTITY_RANGES.establishments.min, ENTITY_RANGES.establishments.max);
  const buCount = randomInt(ENTITY_RANGES.bookableUnits.min, ENTITY_RANGES.bookableUnits.max);
  const tsCount = randomInt(ENTITY_RANGES.timeSlots.min, ENTITY_RANGES.timeSlots.max);
  const resCount = randomInt(ENTITY_RANGES.reservations.min, ENTITY_RANGES.reservations.max);
  const rsCount = randomInt(ENTITY_RANGES.reservationSlots.min, ENTITY_RANGES.reservationSlots.max);

  const establishments = generateEstablishments(estCount);
  const bookableUnits = generateBookableUnits(buCount, establishments);
  const timeSlots = generateTimeSlots(tsCount, bookableUnits);
  const reservations = generateReservations(resCount);
  const reservationSlots = generateReservationSlots(rsCount, reservations, timeSlots);

  // Output as SQL INSERT statements
  let sql = '';

  // Establishments
  establishments.forEach(e => {
    sql += `INSERT INTO establishments (id, owner_id, name, description, address, city, country, state, zip_code, longitude, latitude, created_at, updated_at) VALUES ('${e.id}', '${e.ownerId}', '${e.name.replace("'", "''")}', '${e.description.replace("'", "''")}', '${e.address.replace("'", "''")}', '${e.city.replace("'", "''")}', '${e.country.replace("'", "''")}', '${e.state.replace("'", "''")}', '${e.zipCode.replace("'", "''")}', ${e.longitude}, ${e.latitude}, '${e.createdAt}', '${e.updatedAt}');\n`;
  });

  // Bookable Units
  bookableUnits.forEach(bu => {
    sql += `INSERT INTO bookable_units (id, establishment_id, name, sport_type, description, is_active, created_at) VALUES ('${bu.id}', '${bu.establishmentId}', '${bu.name.replace("'", "''")}', '${bu.sportType}', '${bu.description.replace("'", "''")}', ${bu.isActive}, '${bu.createdAt}');\n`;
  });

  // Time Slots
  timeSlots.forEach(ts => {
    sql += `INSERT INTO time_slots (id, bookable_unit_id, day_of_week, start_time, end_time, is_active) VALUES ('${ts.id}', '${ts.bookableUnitId}', ${ts.dayOfWeek}, '${ts.startTime}', '${ts.endTime}', ${ts.isActive});\n`;
  });

  // Reservations
  reservations.forEach(r => {
    sql += `INSERT INTO reservations (id, user_id, status, notes, created_at) VALUES ('${r.id}', '${r.userId}', '${r.status}', '${r.notes.replace("'", "''")}', '${r.createdAt}');\n`;
  });

  // Reservation Slots
  reservationSlots.forEach(rs => {
    sql += `INSERT INTO reservation_slots (id, reservation_id, time_slot_id, date) VALUES ('${rs.id}', '${rs.reservationId}', '${rs.timeSlotId}', '${rs.date}');\n`;
  });

  fs.writeFileSync('migrations/seed.sql', sql);
  console.log('Seed SQL written to migrations/seed.sql');
}

main();
