LOCAL_PATH := $(call my-dir)
include $(CLEAR_VARS)
LOCAL_MODULE := serie
LOCAL_SRC_FILES := serie.c
include $(BUILD_SHARED_LIBRARY)

# (v16) l'outil d'observation, un programme (pas une bibliothèque) rangé sous un nom en lib*.so pour qu'Android l'installe avec l'appli
include $(CLEAR_VARS)
LOCAL_MODULE := observe
LOCAL_MODULE_FILENAME := libobserve.so
LOCAL_SRC_FILES := observe.c
include $(BUILD_EXECUTABLE)
