import { asNodeFunction } from "../server/http.js";
import { routes } from "../server/routes.js";
export default asNodeFunction(routes.workspace);
