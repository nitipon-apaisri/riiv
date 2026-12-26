/*
 * Blurs what is behind a see-through window. macOS has no public way to set the radius, so this
 * calls the private function that terminal apps use. It is looked up while running: if a macOS
 * update removes it, nothing happens and setBlur gives back false.
 */
#import <AppKit/AppKit.h>
#include <dlfcn.h>
#include <node_api.h>

typedef int (*MainConnection)(void);
typedef int (*SetBlurRadius)(int connection, uint32_t window, int radius);

/** setBlur(handle, radius), with the handle from getNativeWindowHandle(). Main thread only. */
static napi_value SetBlur(napi_env env, napi_callback_info info) {
  size_t count = 2;
  napi_value args[2];
  void *handle = NULL;
  size_t length = 0;
  int32_t radius = 0;
  if (napi_get_cb_info(env, info, &count, args, NULL, NULL) != napi_ok || count != 2 ||
      napi_get_buffer_info(env, args[0], &handle, &length) != napi_ok ||
      length != sizeof(NSView *) || napi_get_value_int32(env, args[1], &radius) != napi_ok) {
    napi_throw_type_error(env, NULL, "setBlur needs a window handle and a radius");
    return NULL;
  }

  NSWindow *window = (*(NSView *__unsafe_unretained *)handle).window;
  MainConnection connection = (MainConnection)dlsym(RTLD_DEFAULT, "CGSMainConnectionID");
  SetBlurRadius set = (SetBlurRadius)dlsym(RTLD_DEFAULT, "CGSSetWindowBackgroundBlurRadius");
  BOOL done = NO;
  if (window && connection && set) {
    // Not quite clear, or the blur also fills the corners outside the window's round ones.
    window.backgroundColor = [NSColor colorWithWhite:1 alpha:0.001];
    done = set(connection(), (uint32_t)window.windowNumber, radius) == 0;
  }
  napi_value result;
  napi_get_boolean(env, done, &result);
  return result;
}

NAPI_MODULE_INIT() {
  napi_value function;
  if (napi_create_function(env, "setBlur", NAPI_AUTO_LENGTH, SetBlur, NULL, &function) == napi_ok) {
    napi_set_named_property(env, exports, "setBlur", function);
  }
  return exports;
}
