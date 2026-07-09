import React from "react";
import {
 View,
 Text,
 StyleSheet,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";


export default function WarningToast({
message,
}:{
message:string;
}){


return (

<View style={styles.container}>


<Ionicons
name="warning"
size={24}
color="#f59e0b"
/>


<Text style={styles.text}>
{message}
</Text>


</View>

);


}




const styles=StyleSheet.create({

container:{
position:"absolute",

top:50,
left:20,
right:20,

backgroundColor:"#fffbeb",

padding:15,
borderRadius:12,

flexDirection:"row",
alignItems:"center",

gap:10,

elevation:5,

},


text:{
color:"#92400e",
fontWeight:"600",
}

});