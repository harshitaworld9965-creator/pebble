import { services as defaults, allFiles, BUCKET } from "./services.js";
import { json, failure } from "./http.js";
import { validateFile, LIMIT } from "./file-validation.js";
function validateCommand(command) {
  if (
    !command ||
    typeof command.requestId !== "string" ||
    command.requestId.length > 100 ||
    !command.requestId ||
    typeof command.type !== "string" ||
    command.trustedFile
  )
    throw Error("Invalid save request.");
}
export function makeRoutes(services = defaults) {
  return {
    workspace: {
      async GET(request) {
        try {
          const user = await services.identity(request);
          return json(await services.present(user, await services.load(user)));
        } catch (e) {
          return failure(e);
        }
      },
      async POST(request) {
        try {
          const user = await services.identity(request);
          const { command, revision } = await request.json();
          validateCommand(command);
          if (["version.add", "attachment.add"].includes(command.type))
            throw Error("Use the file upload action.");
          return json(
            await services.present(
              user,
              await services.save(user, revision, command),
            ),
          );
        } catch (e) {
          return failure(e);
        }
      },
    },
    files: {
      async POST(request) {
        let user, file, command;
        try {
          user = await services.identity(request);
          const body = await request.json();
          ({ file, command } = body);
          validateCommand(command);
          if (!["version.add", "attachment.add"].includes(command.type))
            throw Error("Invalid file action.");
          const current = await services.load(user);
          if (current.workspace.recentRequests.includes(command.requestId))
            return json(await services.present(user, current));
          if (current.revision !== body.revision)
            throw Object.assign(
              Error(
                "Another device changed the workspace. Your uploaded file and draft are kept; load the latest changes before saving again.",
              ),
              { status: 409 },
            );
          if (
            !file ||
            typeof file.name !== "string" ||
            file.name.length > 300 ||
            !Number.isFinite(file.size) ||
            file.size < 1 ||
            file.size > LIMIT
          )
            throw Error("Choose a non-empty file smaller than 10 MB.");
          const extension = file.name.split(".").pop().toLowerCase();
          const expected =
            user.userId + "/" + command.requestId + "." + extension;
          if (
            file.path !== expected ||
            !/^[-a-zA-Z0-9]+$/.test(command.requestId)
          )
            throw Error("Invalid private upload path.");
          const object = await user.client.storage
            .from(BUCKET)
            .download(file.path);
          if (object.error || !object.data)
            throw Error(
              "Your upload could not be opened. Please try uploading again.",
            );
          if (object.data.size > LIMIT || object.data.size !== file.size)
            throw Error(
              "Uploaded file size does not match. Please choose the file again.",
            );
          const mime = validateFile(
            new Uint8Array(await object.data.arrayBuffer()),
            file.name,
            command,
          );
          const result = await services.save(user, body.revision, {
            ...command,
            trustedFile: file.path,
            data: {
              ...command.data,
              filename: file.name,
              mime,
              size: file.size,
            },
          });
          return json(await services.present(user, result));
        } catch (e) {
          return failure(e);
        }
      },
    },
  };
}
export const routes = makeRoutes();
