// Compile-only stand-in for SimHub's GameReaderCommon.dll. Member KINDS matter, not just names: SimHub's GameData exposes
// GameRunning/GameName as properties and NewData/OldData as fields of type StatusDataBase. A field where SimHub has a
// property compiles fine here but fails inside SimHub ("Field not found"), which silently stops the plugin's updates.
// Checked against a real SimHub install with ci/verify (see README).
namespace GameReaderCommon
{
    public abstract class StatusDataBase { }
    public class GameData
    {
        public bool GameRunning { get; set; }
        public string GameName { get; set; }
        public bool GamePaused { get; set; }
        public bool GameInMenu { get; set; }
        public bool GameReplay { get; set; }
        public StatusDataBase OldData;
        public StatusDataBase NewData;
    }
}
