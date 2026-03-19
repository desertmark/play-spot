export class EstablishmentCreatedEvent {
  constructor(
    public readonly establishmentId: string,
    public readonly ownerId: string,
  ) {}
}
