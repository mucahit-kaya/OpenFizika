cmake_minimum_required(VERSION 3.20)
project(openfizika_core LANGUAGES CXX)

add_library(openfizika_core STATIC src/motion.cpp src/free_fall.cpp src/simple_pendulum.cpp)
target_compile_features(openfizika_core PUBLIC cxx_std_20)
target_include_directories(openfizika_core PUBLIC include)
set_target_properties(openfizika_core PROPERTIES POSITION_INDEPENDENT_CODE ON)

include(CTest)
if(BUILD_TESTING)
    add_executable(motion_test tests/motion_test.cpp)
    target_link_libraries(motion_test PRIVATE openfizika_core)
    add_test(NAME flight_and_spring COMMAND motion_test)
    add_executable(motion_probe tests/motion_probe.cpp)
    target_link_libraries(motion_probe PRIVATE openfizika_core)

    add_executable(free_fall_test tests/free_fall_test.cpp)
    target_link_libraries(free_fall_test PRIVATE openfizika_core)
    add_test(NAME free_fall COMMAND free_fall_test)

    add_executable(drop_probe tests/drop_probe.cpp)
    target_link_libraries(drop_probe PRIVATE openfizika_core)

    add_executable(simple_pendulum_test tests/simple_pendulum_test.cpp)
    target_include_directories(simple_pendulum_test PRIVATE src)
    target_link_libraries(simple_pendulum_test PRIVATE openfizika_core)
    add_test(NAME simple_pendulum COMMAND simple_pendulum_test)

    add_executable(pendulum_probe tests/pendulum_probe.cpp)
    target_link_libraries(pendulum_probe PRIVATE openfizika_core)
endif()
