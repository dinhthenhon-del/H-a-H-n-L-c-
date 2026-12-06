bl_info = {
    "name": "Antigravity Blender MCP Bridge",
    "author": "Antigravity Game Studio",
    "version": (1, 0, 0),
    "blender": (3, 0, 0),
    "location": "View3D > Sidebar (N) > Antigravity MCP",
    "description": "Connects Blender directly to Antigravity AI via local TCP socket (port 9876) for 3D/2D game asset creation",
    "category": "Development",
}

import bpy
import json
import socket
import threading
import queue
import traceback
import io
from contextlib import redirect_stdout

HOST = "127.0.0.1"
PORT = 9876

_server_socket = None
_server_running = False
_task_queue = queue.Queue()


def _get_scene_info():
    scene = bpy.context.scene
    objs = []
    for obj in scene.objects:
        objs.append({
            "name": obj.name,
            "type": obj.type,
            "location": [round(v, 4) for v in obj.location],
            "rotation_euler": [round(v, 4) for v in obj.rotation_euler],
            "scale": [round(v, 4) for v in obj.scale],
            "visible": obj.visible_get(),
        })
    return {
        "scene_name": scene.name,
        "blender_version": bpy.app.version_string,
        "render_engine": scene.render.engine,
        "resolution": [scene.render.resolution_x, scene.render.resolution_y],
        "film_transparent": scene.render.film_transparent,
        "active_camera": scene.camera.name if scene.camera else None,
        "object_count": len(objs),
        "objects": objs,
    }


def _get_object_info(name):
    obj = bpy.data.objects.get(name)
    if not obj:
        return {"error": f"Object '{name}' not found"}
    info = {
        "name": obj.name,
        "type": obj.type,
        "location": list(obj.location),
        "rotation_euler": list(obj.rotation_euler),
        "scale": list(obj.scale),
        "dimensions": list(obj.dimensions),
        "materials": [m.name for m in obj.data.materials if m] if hasattr(obj.data, "materials") else [],
        "modifiers": [mod.name for mod in obj.modifiers],
    }
    if obj.type == "MESH" and obj.data:
        info["vertices"] = len(obj.data.vertices)
        info["polygons"] = len(obj.data.polygons)
    return info


def _execute_code(code):
    buf = io.StringIO()
    namespace = {"bpy": bpy, "context": bpy.context, "scene": bpy.context.scene}
    with redirect_stdout(buf):
        exec(code, namespace)
    output = buf.getvalue()
    result_val = namespace.get("result", None)
    return {
        "stdout": output,
        "result": str(result_val) if result_val is not None else "OK",
    }


def _render_scene(output_path, width=None, height=None, transparent=True):
    scene = bpy.context.scene
    if not scene.camera:
        return {"error": "No active camera in scene. Create or assign scene.camera first."}
    if width:
        scene.render.resolution_x = int(width)
    if height:
        scene.render.resolution_y = int(height)
    scene.render.film_transparent = bool(transparent)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.render.filepath = output_path
    bpy.ops.render.render(write_still=True)
    return {
        "rendered_path": output_path,
        "resolution": [scene.render.resolution_x, scene.render.resolution_y],
        "transparent": transparent,
    }


def _process_main_thread_tasks():
    while not _task_queue.empty():
        cmd, resp_q = _task_queue.get()
        try:
            action = cmd.get("type")
            params = cmd.get("params") or {}
            if action == "get_scene_info":
                res = {"status": "success", "result": _get_scene_info()}
            elif action == "get_object_info":
                res = {"status": "success", "result": _get_object_info(params.get("name", ""))}
            elif action == "execute_code":
                res = {"status": "success", "result": _execute_code(params.get("code", ""))}
            elif action == "render_scene":
                res = {
                    "status": "success",
                    "result": _render_scene(
                        params.get("output_path", ""),
                        params.get("width"),
                        params.get("height"),
                        params.get("transparent", True),
                    ),
                }
            else:
                res = {"status": "error", "message": f"Unknown command type: {action}"}
        except Exception as e:
            res = {"status": "error", "message": f"{e}\n{traceback.format_exc()}"}
        resp_q.put(res)
    return 0.05 if _server_running else None


def _handle_client(conn):
    with conn:
        buffer = b""
        while _server_running:
            data = conn.recv(65536)
            if not data:
                break
            buffer += data
            while b"\n" in buffer:
                line, buffer = buffer.split(b"\n", 1)
                line = line.strip()
                if not line:
                    continue
                try:
                    cmd = json.loads(line.decode("utf-8"))
                    resp_q = queue.Queue()
                    _task_queue.put((cmd, resp_q))
                    res = resp_q.get(timeout=120)
                except Exception as e:
                    res = {"status": "error", "message": str(e)}
                conn.sendall((json.dumps(res) + "\n").encode("utf-8"))


def _server_loop():
    global _server_socket, _server_running
    _server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    _server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    _server_socket.bind((HOST, PORT))
    _server_socket.listen(5)
    _server_socket.settimeout(1.0)
    while _server_running:
        try:
            conn, _ = _server_socket.accept()
            t = threading.Thread(target=_handle_client, args=(conn,), daemon=True)
            t.start()
        except socket.timeout:
            continue
        except Exception:
            break
    try:
        _server_socket.close()
    except Exception:
        pass


class AGY_OT_StartServer(bpy.types.Operator):
    bl_idname = "agy_mcp.start_server"
    bl_label = "Start Antigravity MCP Server"

    def execute(self, context):
        global _server_running
        if _server_running:
            self.report({"INFO"}, "Server already running on 127.0.0.1:9876")
            return {"FINISHED"}
        _server_running = True
        threading.Thread(target=_server_loop, daemon=True).start()
        if not bpy.app.timers.is_registered(_process_main_thread_tasks):
            bpy.app.timers.register(_process_main_thread_tasks, persistent=True)
        self.report({"INFO"}, "Antigravity MCP Server started on 127.0.0.1:9876")
        return {"FINISHED"}


class AGY_OT_StopServer(bpy.types.Operator):
    bl_idname = "agy_mcp.stop_server"
    bl_label = "Stop Antigravity MCP Server"

    def execute(self, context):
        global _server_running, _server_socket
        _server_running = False
        if _server_socket:
            try:
                _server_socket.close()
            except Exception:
                pass
        self.report({"INFO"}, "Antigravity MCP Server stopped")
        return {"FINISHED"}


class AGY_PT_Panel(bpy.types.Panel):
    bl_label = "Antigravity MCP"
    bl_idname = "AGY_PT_mcp_panel"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Antigravity MCP"

    def draw(self, context):
        layout = self.layout
        if _server_running:
            layout.label(text="Status: CONNECTED (Port 9876)", icon="CHECKMARK")
            layout.operator("agy_mcp.stop_server", icon="PAUSE")
        else:
            layout.label(text="Status: Stopped", icon="ERROR")
            layout.operator("agy_mcp.start_server", icon="PLAY")


classes = (AGY_OT_StartServer, AGY_OT_StopServer, AGY_PT_Panel)


def register():
    for cls in classes:
        bpy.utils.register_class(cls)


def unregister():
    global _server_running
    _server_running = False
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)


if __name__ == "__main__":
    register()
