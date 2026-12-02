using System;using System.Linq;using System.Reflection;using System.Runtime.CompilerServices;using System.Runtime.Serialization;
// Loads the plugin next to the REAL SimHub DLLs and JIT-compiles every method, so any member that doesn't exist in SimHub
// (wrong name, field vs property, wrong type) fails here instead of inside SimHub. Then runs DataUpdate for real.
class V{static int Main(string[] a){int bad=0;var asm=Assembly.LoadFrom(a[0]);
 foreach(var t in asm.GetTypes())foreach(var m in t.GetMethods(BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance|BindingFlags.Static|BindingFlags.DeclaredOnly).Cast<MethodBase>().Concat(t.GetConstructors(BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance|BindingFlags.Static))){
  if(m.IsAbstract||m.ContainsGenericParameters)continue;try{RuntimeHelpers.PrepareMethod(m.MethodHandle);}catch(Exception e){Console.WriteLine("JIT "+t.Name+"."+m.Name+": "+e.Message);bad++;}}
 var pt=asm.GetType("LianLiRing.LianLiRingPlugin");var p=Activator.CreateInstance(pt);var dm=pt.GetMethod("DataUpdateCore",BindingFlags.NonPublic|BindingFlags.Instance);
 var pmT=Assembly.LoadFrom(a[1]+"/SimHub.Plugins.dll").GetType("SimHub.Plugins.PluginManager");var gdT=Assembly.LoadFrom(a[1]+"/GameReaderCommon.dll").GetType("GameReaderCommon.GameData");
 foreach(bool run in new[]{false,true}){var gd=Activator.CreateInstance(gdT);gdT.GetProperty("GameRunning").SetValue(gd,run);gdT.GetProperty("GameName").SetValue(gd,run?"Wreckfest2":"");
  try{dm.Invoke(p,new object[]{FormatterServices.GetUninitializedObject(pmT),gd});}catch(TargetInvocationException e){Console.WriteLine("DataUpdate(running="+run+"): "+e.InnerException.GetType().Name+" "+e.InnerException.Message);bad++;}}
 var snap=pt.GetField("Snapshot",BindingFlags.NonPublic|BindingFlags.Instance).GetValue(p) as System.Collections.IDictionary;Console.WriteLine("snapshot keys: "+(snap==null?0:snap.Count));if(snap==null||snap.Count==0)bad++;
 Console.WriteLine(bad==0?"VERIFY OK":"VERIFY FAILED: "+bad);return bad;}}
