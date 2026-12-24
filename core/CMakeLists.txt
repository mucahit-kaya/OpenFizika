cmake_minimum_required(VERSION 3.20)
project(openfizika_core LANGUAGES CXX)

add_library(openfizika_core STATIC src/free_fall.cpp)
target_compile_features(openfizika_core PUBLIC cxx_std_20)
target_include_directories(openfizika_core PUBLIC include)
set_target_properties(openfizika_core PROPERTIES POSITION_INDEPENDENT_CODE ON)

include(CTest)
if(BUILD_TESTING)
    add_executable(free_fall_test tests/free_fall_test.cpp)
    target_link_libraries(free_fall_test PRIVATE openfizika_core)
    add_test(NAME free_fall COMMAND free_fall_test)

    add_executable(drop_probe tests/drop_probe.cpp)
    target_link_libraries(drop_probe PRIVATE openfizika_core)
endif()
