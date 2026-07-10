import React from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";


export default function SuccessToast({
  message,
}:{
  message:string;
}) {


return (

<View style={styles.container}>


<Ionicons
 name="checkmark-circle"
 size={24}
 color="#22c55e"
/>


<Text style={styles.text}>
{message}
</Text>


</View>

);


}



const styles = StyleSheet.create({

container:{
    position:"absolute",
    bottom:30,
    left:20,
    right:20,

    backgroundColor:"#ecfdf5",

    padding:15,
    borderRadius:12,

    flexDirection:"row",
    alignItems:"center",

    gap:10,

    elevation:5,

},

text:{
    fontSize:15,
    color:"#166534",
    fontWeight:"600",
}

});