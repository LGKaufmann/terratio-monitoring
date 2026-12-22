export class UnsupportedImageTypeError extends Error {
  constructor() {
    super("Formato de imagen no permitido");
    this.name = "UnsupportedImageTypeError";
  }
}
