// Only the members Cluster Studio uses, matching SimHub's public API.
using System;
using GameReaderCommon;
namespace SimHub.Plugins
{
    public class PluginManager
    {
        public object GetPropertyValue(string propertyName) => null;
        public void AddAction(string actionName, Type pluginType, Action<PluginManager, string> actionStart, Action<PluginManager, string> actionEnd) { }
    }
    public interface IPlugin { PluginManager PluginManager { get; set; } void Init(PluginManager pluginManager); void End(PluginManager pluginManager); }
    public interface IDataPlugin : IPlugin { void DataUpdate(PluginManager pluginManager, ref GameData data); }
    [AttributeUsage(AttributeTargets.Class)] public class PluginNameAttribute : Attribute { public PluginNameAttribute(string name) { } }
    [AttributeUsage(AttributeTargets.Class)] public class PluginAuthorAttribute : Attribute { public PluginAuthorAttribute(string author) { } }
    [AttributeUsage(AttributeTargets.Class)] public class PluginDescriptionAttribute : Attribute { public PluginDescriptionAttribute(string description) { } }
}
